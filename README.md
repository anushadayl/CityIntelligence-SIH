# City Intelligence — Smart India Hackathon

City Intelligence is a team-built multi-camera traffic-monitoring prototype prepared for Smart India Hackathon (SIH). The project was selected by our college for the SIH presentation round. It brings a React dashboard together with an optional FastAPI service and YOLO/EasyOCR inference pipeline for vehicle and number-plate events.

## What is in this repository

- **Dashboard:** React, TypeScript and Vite interface for camera views, event review, analytics and vehicle trajectories.
- **Demo replay:** scripted events power the dashboard's demo flow. The replay is illustrative; it is not a live camera feed or live model output. The sample camera-overlay geometry is stored as a demo fixture with non-identifying placeholder vehicle IDs; the original imagery is not included.
- **Inference API:** FastAPI endpoints for frame detection and event streaming. Frame inference requires locally supplied compatible YOLO weights; EasyOCR is optional at runtime. The frontend's live-engine adapter is currently a stub and is not wired to the API.
- **Data preparation:** scripts for converting Pascal VOC plate annotations to YOLO format and inspecting prepared labels.

No surveillance footage, license-plate imagery, plate records, trained weights, datasets, or generated outputs are included. Demo plate-like strings in the source have been replaced with non-identifying placeholders. Use only footage and plate data you are authorized to process.

## Run the dashboard

```bash
cd frontend_/project
npm ci
npm run dev
```

For a production build, run `npm run build` from `frontend_/project`.

## Run the API

```bash
cd backend
python -m venv .venv
# Activate the environment, then:
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The `requirements.txt` includes the heavier model/OCR stack. The API is served locally on port 8000 by default. Open `http://127.0.0.1:8000/docs` for the interactive API schema.

To enable frame inference, set `AI_ENGINE_MODEL_PATH` to a compatible local YOLO weights file before starting the API. The file is not included. The event buffer is in memory and is cleared when the service restarts. Configure `AI_ENGINE_CORS_ORIGINS` for the frontend origin if needed.

## Data preparation

`ml/data_prep/voc_to_yolo.py` converts a local Pascal VOC-style dataset into YOLO labels. See [`ml/data_prep/README.md`](ml/data_prep/README.md) for the expected input structure and options. Provide your own authorized dataset; generated files belong under the ignored `ml/processed/` directory.

## Current scope

This repository documents a college-selected SIH presentation prototype. It is not represented as a deployed city system. The included frontend demo uses scripted events, and the live frontend-to-backend connection still needs integration. Real inference depends on compatible trained weights and local model setup.