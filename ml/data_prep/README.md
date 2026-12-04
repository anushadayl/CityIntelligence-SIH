# SIH26127 — ML area: data preparation + processed datasets

```
ml/
├── data_prep/
│   ├── voc_to_yolo.py     READ-ONLY converter: Pascal VOC XMLs → YOLO dataset
│   └── README.md
└── processed/             everything generated lives here (never touches dataset:)
    ├── yolo/              images/train · images/val · labels/train · labels/val
    │                      · data.yaml · plate_metadata.json · plates.csv
    └── prep_report.json   counts, skips, invalid files, warnings
```

## Run

```bash
python3 ml/data_prep/voc_to_yolo.py            # defaults: dataset:/archive → ml/processed/yolo
python3 ml/data_prep/voc_to_yolo.py --dry-run  # validate without writing anything
```

The script needs only the Python standard library. It reads `dataset:/archive`
recursively and never writes there.

## Output format (YOLO)

Each label is one line: `0 <cx> <cy> <w> <h>` (normalized 0–1), where
`0 = license_plate` is the only class.

Plate **text** (from the XML `<name>`) is deliberately excluded from the
labels — it lives in `plate_metadata.json` / `plates.csv` for later EasyOCR
evaluation.

## Train/val split

Deterministic 80/20 split (`--seed 42`, `--val-frac 0.2`); image + label pairs
are always kept together. Split changes: `--seed` / `--val-frac`.

## Skipped / invalid

`dataset:/archive/State-wise_OLX/MH/MH5.xml` is an orphan (no image) and is
skipped by name. Every skip/invalid/warning is recorded in
`ml/processed/prep_report.json`.