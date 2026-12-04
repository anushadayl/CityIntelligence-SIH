#!/usr/bin/env python3
"""
visualize_yolo.py — visual check of a few YOLO samples (READ-ONLY on the dataset).

Draws the license_plate bounding box on ~12 random images from the generated
YOLO dataset (ml/processed/yolo) and writes the annotated copies to
ml/processed/visual_check/ — never touching the generated or raw dataset.

Reports:
  * where the images were saved
  * how many were generated
  * whether every selected image had a valid label
  * any annotation problems detected (e.g. bbox out of image bounds, degenerate box)

Usage:
    .python-env/bin/python ml/data_prep/visualize_yolo.py [COUNT] [--seed N] [--out DIR]

Requires only Pillow (installed into the project venv at .python-env/). It is a
verification/visualization step only — no inference, no training, no data written
to the raw dataset or to ml/processed/yolo.
"""

from __future__ import annotations

import json
import random
import sys
from pathlib import Path
from typing import List, Tuple

DATASET = Path(__file__).resolve().parents[2] / "ml" / "processed" / "yolo"
METADATA = DATASET / "plate_metadata.json"
_DEFAULT_OUT = Path(__file__).resolve().parents[2] / "ml" / "processed" / "visual_check"
BOX_COLOR = (255, 60, 60)      # red
TEXT_COLOR = (255, 255, 255)   # white
MAX_FILES_PER_SOURCE = 12


def _load_metadata() -> dict:
    fb = json.load(open(METADATA))
    by_label = {e["label"]: e for e in fb["entries"]}
    by_image = {e["image"]: e for e in fb["entries"]}
    return fb, by_label, by_image


def _samples(count: int, *, seed: int, by_label: dict, by_image: dict) -> List[Path]:
    """Pick N distinct label paths, then ensure no single source dominates a sample."""
    rng = random.Random(seed)
    items = list(by_label.keys())  # relative paths, e.g. 'labels/train/PY16.txt'
    rng.shuffle(items)
    chosen: List[Path] = []
    used_sources: dict = {}  # source_image -> how many chosen
    for rel in items:
        if len(chosen) >= count:
            break
        meta = by_label[rel]
        src = meta["source_image"]
        if used_sources.get(src, 0) >= MAX_FILES_PER_SOURCE:
            continue
        chosen.append(rel)  # keep as str to match by_label / by_image keys
        used_sources[src] = used_sources.get(src, 0) + 1
    return chosen


def _read_label(fp: Path) -> Tuple[str, str, str] | None:
    """Read a YOLO label at its resolved absolute path. Returns None on any problem."""
    try:
        bits = fp.read_text().strip().split()
    except Exception:
        return None
    if len(bits) != 5:
        return None
    cls, cx, cy, w, h = bits
    if cls != "0":
        return None
    try:
        vals = tuple(float(v) for v in (cx, cy, w, h))
    except ValueError:
        return None
    cx, cy, w, h = vals
    if not (0.0 <= cx <= 1 and 0.0 <= cy <= 1 and 0.0 < w <= 1 and 0.0 < h <= 1):
        return None
    return (cx, cy, w, h), cls, f"{cls} {cx:.6f} {cy:.6f} {w:.6f} {h:.6f}"







def _draw(img_path: Path, x, y, w, h, _, meta, out_path: Path) -> Tuple[bool, str]:
    try:
        from PIL import Image, ImageDraw, ImageFont
    except Exception as exc:
        raise SystemExit(f"Pillow import failed: {exc}") from exc

    im = Image.open(img_path).convert("RGB")
    draw = ImageDraw.Draw(im)
    img_w, img_h = im.size

    # YOLO -> top-left pixel + width/height
    cx_px = x * img_w
    cy_px = y * img_h
    half_w = w * img_w / 2
    half_h = h * img_h / 2
    left = max(0, cx_px - half_w)
    top = max(0, cy_px - half_h)
    right = min(img_w, cx_px + half_w)
    bottom = min(img_h, cy_px + half_h)

    # warnings if the annotation punches through the image edge
    warnings: List[str] = []
    ext_left = cx_px - half_w
    ext_top = cy_px - half_h
    ext_right = cx_px + half_w
    ext_bottom = cy_px + half_h
    if ext_left < -1 or ext_top < -1:
        warnings.append("bbox extends outside the image (top/left)")
    if ext_right > img_w + 1 or ext_bottom > img_h + 1:
        warnings.append("bbox extends outside the image (bottom/right)")

    # degenerate box = essentially no plate area
    deg = (right - left) <= 1 or (bottom - top) <= 1
    if deg:
        warnings.append("degenerate (near-zero-area) bbox")

    draw.rectangle([left, top, right, bottom], outline=BOX_COLOR, width=max(2, min(img_w, img_h) // 250))
    plate = meta.get("plate_text", "???")
    label_text = f"{meta['split']}  plate={plate}  {meta['source_archive']}"
    # small caption under the image + a second line if there was a warning
    font = None
    try:
        font = ImageFont.truetype("DejaVuSans-Bold.ttf", 16)
    except Exception:
        try:
            font = ImageFont.truetype("Arial.ttf", 16)
        except Exception:
            font = ImageFont.load_default()

    pad = 6
    caption_w = img_w
    h0 = 18
    h1 = 18
    rows = [label_text] + warnings + [f"yolo: {w:.4f} {x:.4f} {y:.4f} {h:.4f}"]
    total_h = pad + len(rows) * (h0 + 2) + pad
    canvas = Image.new("RGB", (img_w, img_h + total_h), (30, 30, 30))
    canvas.paste(im, (0, total_h))
    d2 = ImageDraw.Draw(canvas)
    y0 = 0
    for row in rows:
        d2.text((pad, y0), row, fill=TEXT_COLOR if not any(True for _ in ()) else (255, 255, 255), font=font)
        y0 += h0 + 2
    canvas.save(out_path)
    return deg, "  ".join(warnings)


def main() -> int:
    count = 12
    seed = 7
    out_path = None
    args = sys.argv[1:]
    i = 0
    while i < len(args):
        a = args[i]
        if a == "--seed" and i + 1 < len(args):
            seed = int(args[i + 1]); i += 2; continue
        if a == "--out" and i + 1 < len(args):
            out_path = Path(args[i + 1]); i += 2; continue
        try:
            count = int(a)
        except ValueError:
            print(f"unknown arg: {a!r}", file=sys.stderr)
            return 2
        i += 1
    # module-level defaults
    global OUT
    OUT = out_path

    if not METADATA.is_file():
        print(f"error: metadata not found at {METADATA}", file=sys.stderr)
        return 1
    fb, by_label, by_image = _load_metadata()
    out_dir = OUT or Path(_DEFAULT_OUT)
    out_dir.mkdir(parents=True, exist_ok=True)

    samples = _samples(count, seed=seed, by_label=by_label, by_image=by_image)
    if not samples:
        print("nothing to visualize (no labels found)")
        return 1

    ok = 0
    problems: list[str] = []
    for rel in samples:  # rel is a str key into by_label / by_image
        meta = by_label.get(rel)
        if meta is None:
            problems.append(f"{rel}: no metadata entry")
            continue
        img_path = DATASET / meta["image"]
        lbl_path = DATASET / meta["label"]
        bits, _, _ = _read_label(lbl_path)
        if bits is None:
            problems.append(f"{meta['label']}: label missing/malformed")
            continue
        if not img_path.is_file():
            problems.append(f"{meta['image']}: image missing")
            continue
        img = img_path
        if not img.is_file():
            problems.append(f"{lp.name}: image missing ({meta['image']})")
            continue

        (cx, cy, w, h) = (float(x) for x in bits)
        if not (0 <= cx <= 1 and 0 <= cy <= 1 and 0 < w <= 1 and 0 < h <= 1):
            problems.append(f"{lp.name}: normalized coords out of [0,1]: {(cx,cy,w,h)}")
            continue

        out_name = f"{Path(meta['label']).stem}.jpg"
        out_path = out_dir / out_name
        deg, warn = _draw(img, cx, cy, w, h, bits[1], meta, out_path)
        state = "ok" if not deg and not warn else "reviewed"
        ok += 1
        problem_text = (warn + ("  DEGENERATE" if deg else "")) or "looks normal"
        print(f"  [{ok:02d}] {out_name:46s}  plate={meta['plate_text']:18s}  {state:8s}  {problem_text}")

    print()
    print(f"Saved {len(samples)} visualized images to: {out_dir.resolve()}")
    print(f"Selected: {len(samples)}   With valid label: {ok}   Problems: {len(problems)}")
    if problems:
        print("PROBLEMS DETECTED:")
        for p in problems:
            print(f"  - {p}")
    else:
        print("None.")
    return 0


if __name__ == "__main__":
    sys.exit(main())