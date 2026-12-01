"""Atomic JSON-file storage backend with Pydantic validation."""

from __future__ import annotations

import json
import os
import tempfile
from pathlib import Path
from typing import List, Type, TypeVar

from pydantic import BaseModel

from backend.database.base import StorageBackend
from backend.database.schemas import Notification, Organization, Source, Vacancy, VacancyUpdate
from backend.logger import get_logger

T = TypeVar("T", bound=BaseModel)
logger = get_logger("govit.storage")


class JsonStorageBackend(StorageBackend):
    """Reads and writes validated JSON arrays to a data directory."""

    def __init__(self, data_dir: Path) -> None:
        self.data_dir = Path(data_dir)
        self.data_dir.mkdir(parents=True, exist_ok=True)

    def _load_list(self, filename: str, model: Type[T]) -> List[T]:
        path = self.data_dir / filename
        if not path.exists():
            return []
        try:
            raw = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            logger.error("Corrupted JSON in %s: %s", path, exc)
            raise ValueError(f"Invalid JSON in {path}: {exc}") from exc
        if not isinstance(raw, list):
            raise ValueError(f"Expected JSON list in {path}")
        return [model.model_validate(item) for item in raw]

    def _save_list(self, filename: str, items: List[T], model: Type[T]) -> None:
        validated = [model.model_validate(i).model_dump(mode="json") for i in items]
        target = self.data_dir / filename
        payload = json.dumps(validated, indent=2, ensure_ascii=False) + "\n"
        fd, tmp_path = tempfile.mkstemp(
            dir=str(self.data_dir), prefix=f".{filename}.", suffix=".tmp"
        )
        try:
            with os.fdopen(fd, "w", encoding="utf-8") as handle:
                handle.write(payload)
            os.replace(tmp_path, target)
        except Exception:
            if os.path.exists(tmp_path):
                os.unlink(tmp_path)
            raise

    def load_organizations(self) -> List[Organization]:
        return self._load_list("organizations.json", Organization)

    def save_organizations(self, items: List[Organization]) -> None:
        self._save_list("organizations.json", items, Organization)

    def load_sources(self) -> List[Source]:
        return self._load_list("sources.json", Source)

    def save_sources(self, items: List[Source]) -> None:
        self._save_list("sources.json", items, Source)

    def load_notifications(self) -> List[Notification]:
        return self._load_list("notifications.json", Notification)

    def save_notifications(self, items: List[Notification]) -> None:
        self._save_list("notifications.json", items, Notification)

    def load_vacancies(self) -> List[Vacancy]:
        return self._load_list("vacancies.json", Vacancy)

    def save_vacancies(self, items: List[Vacancy]) -> None:
        self._save_list("vacancies.json", items, Vacancy)

    def load_updates(self) -> List[VacancyUpdate]:
        return self._load_list("updates.json", VacancyUpdate)

    def save_updates(self, items: List[VacancyUpdate]) -> None:
        self._save_list("updates.json", items, VacancyUpdate)
