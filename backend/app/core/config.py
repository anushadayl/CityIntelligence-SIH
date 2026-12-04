"""Runtime settings, overridable via environment variables."""

from __future__ import annotations

import os
from pathlib import Path


class Settings:
    def __init__(self) -> None:
        self.host: str = os.environ.get("AI_ENGINE_HOST", "127.0.0.1")
        self.port: int = int(os.environ.get("AI_ENGINE_PORT", "8000"))

        # Origins allowed to call this API (the Vite dev server by default).
        raw = os.environ.get("AI_ENGINE_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
        self.cors_origins: list[str] = [o.strip() for o in raw.split(",") if o.strip()]

        # Where the trained YOLO weights will live (empty until training happens).
        self.model_path: str = os.environ.get("AI_ENGINE_MODEL_PATH", "")

        # In-memory ring buffer for recently ingested events (no persistence yet).
        self.max_recent_events: int = int(os.environ.get("AI_ENGINE_MAX_RECENT_EVENTS", "200"))

        # Optional path to the prepared YOLO dataset (ml/processed/yolo).
        self.dataset_yaml: str = os.environ.get(
            "AI_ENGINE_DATASET_YAML",
            str(Path(__file__).resolve().parents[3] / "ml" / "processed" / "yolo" / "data.yaml"),
        )


settings = Settings()