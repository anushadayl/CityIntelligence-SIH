#!/usr/bin/env python3
"""
voc_to_yolo.py — SIH26127 dataset preparation (READ-ONLY on the raw dataset).

Converts the Pascal VOC / labelImg XML annotations under ./dataset:/archive/
into a YOLO-format training dataset:

    ml/processed/yolo/
    ├── images/train/        (copied images)
    ├── images/val/
    ├── labels/train/        (normalized .txt labels, one class: license_plate)
    ├── labels/val/
    ├── data.yaml
    └── plate_metadata.json  (plate text per image — for later EasyOCR eval)

Guarantees:
  * NEVER writes to ./dataset: — source files are only ever opened read-only.
  * Exactly one detection class:  0 = license_plate
  * Plate text is preserved in metadata (plate_metadata.json / plates.csv),
    NEVER inside the YOLO label (the label line is only "0 cx cy w h").
  * Deterministic 80/20 train/val split (fixed seed, image+label kept together).
  * Skips the known orphan  dataset:/archive/State-wise_OLX/MH/MH5.xml
    and records every skip / invalid file / warning in prep_report.json.
  * Output is written to ml/processed/ — completely separate from the raw data.

Requires only the Python 3 standard library.

Usage:
    python3 ml/data_prep/voc_to_yolo.py [--dataset PATH] [--output PATH]
                                        [--report PATH] [--val-frac 0.2]
                                        [--seed 42] [--dry-run]
"""

from __future__ import annotations

import argparse
import json
import random
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional, Tuple
from xml.etree import ElementTree as ET

PLATE_CLASS_ID = 0
PLATE_CLASS_NAME = "license_plate"

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp"}

# Known XMLs in the raw dataset that have NO matching image.
# dataset:/archive/State-wise_OLX/MH/MH5.xml
ORPHAN_XML_NAMES = {"MH5.xml"}

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DATASET = PROJECT_ROOT / "dataset:"
DEFAULT_OUTPUT = PROJECT_ROOT / "ml" / "processed" / "yolo"
DEFAULT_REPORT = PROJECT_ROOT / "ml" / "processed" / "prep_report.json"


# ---------------------------------------------------------------------------
# Parsing
# ---------------------------------------------------------------------------

def parse_annotation(xml_path: Path) -> dict:
    """Parse one Pascal VOC XML. Raises ValueError with a human reason on bad files."""
    tree = ET.parse(str(xml_path))
    root = tree.getroot()

    filename = (root.findtext("filename") or "").strip()
    if not filename:
        raise ValueError("missing <filename>")

    size_el = root.find("size")
    if size_el is None or size_el.findtext("width") is None or size_el.findtext("height") is None:
        raise ValueError("missing or incomplete <size>")
    width = int(size_el.findtext("width").strip())
    height = int(size_el.findtext("height").strip())
    if width <= 0 or height <= 0:
        raise ValueError(f"invalid <size> {width}x{height}")

    obj = root.find("object")
    if obj is None:
        raise ValueError("no <object> found")

    name = (obj.findtext("name") or "").strip()
    bb = obj.find("bndbox")
    if bb is None:
        raise ValueError("no <bndbox> found")
    try:
        xmin = float(bb.findtext("xmin").strip())
        ymin = float(bb.findtext("ymin").strip())
        xmax = float(bb.findtext("xmax").strip())
        ymax = float(bb.findtext("ymax").strip())
    except (AttributeError, ValueError):
        raise ValueError("incomplete <bndbox> coordinates")

    if xmax <= xmin or ymax <= ymin:
        raise ValueError(f"degenerate bbox ({xmin},{ymin})-({xmax},{ymax})")

    return {
        "xml_path": xml_path,
        "filename": filename,
        "width": width,
        "height": height,
        "plate_text": name,
        "bbox_px": {"xmin": xmin, "ymin": ymin, "xmax": xmax, "ymax": ymax},
    }


def find_image(xml_dir: Path, filename: str) -> Optional[Path]:
    """Locate the image file referenced by an XML, in the same folder.

    Tries, in order: exact name -> case-insensitive name -> stem match
    (covers e.g. an XML referencing '.jpeg' while only the '.png' twin exists).
    """
    if not filename:
        return None
    candidate = xml_dir / filename
    if candidate.is_file() and candidate.suffix.lower() in IMAGE_EXTS:
        return candidate

    low = filename.lower()
    for cand in xml_dir.iterdir():
        if not cand.is_file() or cand.suffix.lower() not in IMAGE_EXTS:
            continue
        if cand.name.lower() == low:
            return cand
    # Stem-only match as a last resort (same base name, any image extension).
    stem = Path(filename).stem.lower()
    for cand in xml_dir.iterdir():
        if not cand.is_file() or cand.suffix.lower() not in IMAGE_EXTS:
            continue
        if cand.stem.lower() == stem:
            return cand
    return None


def to_yolo_box(box: Dict[str, float], img_w: int, img_h: int) -> Tuple[str, Optional[str]]:
    """Convert a pixel bbox to YOLO normalized coords, clamped into [0, 1].

    Clamping happens at the PIXEL level first (xmin/ymin >= 0, xmax/ymax <=
    image size), so the resulting box always lies inside the image. This fires
    when a source annotation sticks out of the image bounds; the box is then
    trimmed to the visible part and the event recorded as a warning.
    Raises ValueError if clamping collapses the box to zero area.
    """
    xmin = max(0.0, box["xmin"])
    ymin = max(0.0, box["ymin"])
    xmax = min(float(img_w), box["xmax"])
    ymax = min(float(img_h), box["ymax"])

    warning = None
    if (xmin, ymin, xmax, ymax) != (box["xmin"], box["ymin"], box["xmax"], box["ymax"]):
        warning = f"bbox outside image bounds, clamped to visible part: {box}"
    if xmax <= xmin or ymax <= ymin:
        raise ValueError(f"bbox collapsed after clamping {box} to {img_w}x{img_h}")

    cx = (xmin + xmax) / 2.0 / img_w
    cy = (ymin + ymax) / 2.0 / img_h
    w = (xmax - xmin) / img_w
    h = (ymax - ymin) / img_h
    return f"{PLATE_CLASS_ID} {cx:.6f} {cy:.6f} {w:.6f} {h:.6f}", warning


# ---------------------------------------------------------------------------
# Output writers
# ---------------------------------------------------------------------------

def _unique_copy(src: Path, dest_dir: Path, used_names: set) -> Path:
    """Copy src into dest_dir, de-duplicating basenames with a numeric suffix."""
    base = src.name
    stem, ext = base.rsplit(".", 1) if "." in base else (base, "")
    out_name, i = base, 1
    while out_name.lower() in used_names:
        out_name = f"{stem}__{i}.{ext}" if ext else f"{stem}__{i}"
        i += 1
    used_names.add(out_name.lower())
    shutil.copy2(src, dest_dir / out_name)
    return dest_dir / out_name


def write_data_yaml(output: Path) -> None:
    content = (
        "# SIH26127 — YOLO dataset config (generated by ml/data_prep/voc_to_yolo.py)\n"
        "# path is absolute so `yolo train data=<this file>` works from anywhere.\n"
        f"path: {output.resolve()}\n"
        "train: images/train\n"
        "val: images/val\n"
        "nc: 1\n"
        "names:\n"
        f"  {PLATE_CLASS_ID}: {PLATE_CLASS_NAME}\n"
    )
    (output / "data.yaml").write_text(content)


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------

def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset", type=Path, default=DEFAULT_DATASET,
                        help=f"raw VOC dataset root (default: {DEFAULT_DATASET})")
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT,
                        help=f"YOLO output dir (default: {DEFAULT_OUTPUT})")
    parser.add_argument("--report", type=Path, default=DEFAULT_REPORT,
                        help=f"report JSON path (default: {DEFAULT_REPORT})")
    parser.add_argument("--val-frac", type=float, default=0.2, help="validation fraction (default: 0.2)")
    parser.add_argument("--seed", type=int, default=42, help="random seed for the split (default: 42)")
    parser.add_argument("--dry-run", action="store_true",
                        help="scan + validate everything but write no output files")
    args = parser.parse_args()

    if not (0.0 < args.val_frac < 1.0):
        print(f"error: --val-frac must be in (0, 1), got {args.val_frac}", file=sys.stderr)
        return 2

    xml_paths = sorted(args.dataset.rglob("*.xml"))
    print(f"Found {len(xml_paths)} XML files under {args.dataset}")

    records: List[dict] = []          # one per successfully processed image
    skipped: List[dict] = []          # explicitly skipped orphans
    invalid: List[dict] = []          # unparseable / no image
    warnings: List[dict] = []         # processed, but with a caveat
    per_archive: Dict[str, dict] = {}
    used_names: set = set()

    for xml_path in xml_paths:
        archive = xml_path.parent.name
        per_archive.setdefault(archive, {"xmls": 0, "processed": 0})
        per_archive[archive]["xmls"] += 1

        # --- explicit orphan skip list ---
        if xml_path.name in ORPHAN_XML_NAMES:
            skipped.append({"xml": str(xml_path.relative_to(args.dataset)),
                            "reason": "orphan — no matching image (explicit skip list)"})
            continue

        # --- parse ---
        try:
            ann = parse_annotation(xml_path)
        except (ET.ParseError, ValueError) as exc:
            invalid.append({"xml": str(xml_path.relative_to(args.dataset)), "reason": str(exc)})
            continue

        # --- locate image (read-only!) ---
        image_path = find_image(xml_path.parent, ann["filename"])
        if image_path is None:
            invalid.append({"xml": str(xml_path.relative_to(args.dataset)),
                            "reason": f"no image found for <filename>{ann['filename']}</filename>"})
            continue

        # --- convert bbox ---
        try:
            yolo_line, warn = to_yolo_box(ann["bbox_px"], ann["width"], ann["height"])
        except ValueError as exc:
            invalid.append({"xml": str(xml_path.relative_to(args.dataset)), "reason": str(exc)})
            continue
        if warn:
            warnings.append({"xml": str(xml_path.relative_to(args.dataset)), "warning": warn})

        records.append({
            "source_xml": str(xml_path.relative_to(args.dataset)),
            "source_image": str(image_path.relative_to(args.dataset)),
            "plate_text": ann["plate_text"],
            "image_w": ann["width"],
            "image_h": ann["height"],
            "bbox_px": ann["bbox_px"],
            "yolo_line": yolo_line,
            "archive": archive,
        })
        per_archive[archive]["processed"] += 1

    if not records:
        print("error: no usable annotations found — nothing to split", file=sys.stderr)
        return 1

    # --- deterministic split ---
    rng = random.Random(args.seed)
    rng.shuffle(records)
    n_val = int(round(len(records) * args.val_frac))
    val_records, train_records = records[:n_val], records[n_val:]

    print(f"Split: {len(train_records)} train / {len(val_records)} val (seed={args.seed}, val_frac={args.val_frac})")

    if not args.dry_run:
        for split, subset in (("train", train_records), ("val", val_records)):
            img_dir = args.output / "images" / split
            lbl_dir = args.output / "labels" / split
            img_dir.mkdir(parents=True, exist_ok=True)
            lbl_dir.mkdir(parents=True, exist_ok=True)
            for rec in subset:
                copied = _unique_copy(Path(args.dataset) / rec["source_image"], img_dir, used_names)
                label_path = lbl_dir / f"{copied.stem}.txt"
                label_path.write_text(rec["yolo_line"] + "\n")
                rec["image"] = str(copied.relative_to(args.output))
                rec["label"] = str(label_path.relative_to(args.output))

        write_data_yaml(args.output)
        write_metadata(args.output, train_records, val_records)
        print(f"Wrote YOLO dataset to {args.output.resolve()}")

    # --- report ---
    report = {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "dry_run": args.dry_run,
        "source_root": str(args.dataset.resolve()),
        "output_root": str(args.output.resolve()) if not args.dry_run else None,
        "class": {str(PLATE_CLASS_ID): PLATE_CLASS_NAME},
        "split": {"val_fraction": args.val_frac, "seed": args.seed,
                  "train": len(train_records), "val": len(val_records)},
        "totals": {
            "xmls_found": len(xml_paths),
            "processed": len(records),
            "skipped_orphan": len(skipped),
            "invalid": len(invalid),
            "warnings": len(warnings),
        },
        "per_archive": per_archive,
        "skipped": skipped,
        "invalid": invalid,
        "warnings": warnings,
    }
    if not args.dry_run:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
        print(f"Report written to {args.report.resolve()}")

    print("\n=== SUMMARY ===")
    print(f"  XMLs found        : {len(xml_paths)}")
    print(f"  Processed (pairs) : {len(records)}")
    print(f"  Train / Val       : {len(train_records)} / {len(val_records)}")
    print(f"  Skipped (orphan)  : {len(skipped)}")
    print(f"  Invalid           : {len(invalid)}")
    print(f"  Warnings          : {len(warnings)}")
    if skipped:
        for s in skipped:
            print(f"    skipped: {s['xml']}  ({s['reason']})")
    if invalid:
        for i in invalid:
            print(f"    invalid: {i['xml']}  ({i['reason']})")
    return 0


def write_metadata(output: Path, train_records: List[dict], val_records: List[dict]) -> None:
    """plate_metadata.json (full) + plates.csv (flat, for OCR evaluation)."""
    entries = []
    for rec in train_records + val_records:
        entries.append({
            "image": rec["image"],
            "label": rec["label"],
            "split": "train" if rec in train_records else "val",
            "plate_text": rec["plate_text"],
            "source_archive": rec["archive"],
            "source_xml": rec["source_xml"],
            "source_image": rec["source_image"],
            "image_size": [rec["image_w"], rec["image_h"]],
            "bbox_pixels": rec["bbox_px"],
        })
    meta = {
        "description": "Plate text per YOLO image. Used ONLY for later EasyOCR "
                       "evaluation — plate text is deliberately NOT in the YOLO labels.",
        "class": {str(PLATE_CLASS_ID): PLATE_CLASS_NAME},
        "count": len(entries),
        "entries": entries,
    }
    (output / "plate_metadata.json").write_text(
        json.dumps(meta, indent=2, ensure_ascii=False) + "\n"
    )

    import csv
    with open(output / "plates.csv", "w", newline="", encoding="utf-8") as fh:
        writer = csv.writer(fh)
        writer.writerow(["image", "split", "plate_text", "source_archive"])
        for e in entries:
            writer.writerow([e["image"], e["split"], e["plate_text"], e["source_archive"]])


if __name__ == "__main__":
    sys.exit(main())