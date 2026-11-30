"""Source health monitoring and crawl state reporting."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict

from backend.database.base import StorageBackend
from backend.database.schemas import HealthStatus


def compute_source_health(storage: StorageBackend) -> Dict[str, object]:
    """Compute source health and today's discovery metrics."""
    sources = storage.load_sources()
    notifications = storage.load_notifications()
    vacancies = storage.load_vacancies()

    today_prefix = datetime.now(timezone.utc).date().isoformat()
    docs_today = sum(
        1 for n in notifications if n.first_discovered_at.startswith(today_prefix)
    )
    vacs_today = sum(
        1 for v in vacancies if v.first_discovered_at.startswith(today_prefix)
    )

    return {
        "last_run_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
        "total_sources": len(sources),
        "active_sources": sum(1 for s in sources if s.enabled),
        "healthy_sources": sum(1 for s in sources if s.health_status == HealthStatus.HEALTHY),
        "degraded_sources": sum(1 for s in sources if s.health_status == HealthStatus.DEGRADED),
        "failed_sources": sum(1 for s in sources if s.health_status == HealthStatus.FAILED),
        "documents_discovered_today": docs_today,
        "vacancies_extracted_today": vacs_today,
        "total_notifications": len(notifications),
        "total_vacancies": len(vacancies),
    }


def save_crawl_state(storage: StorageBackend, state_path: Path) -> Dict[str, object]:
    """Persist computed health metrics to data/crawl_state.json."""
    summary = compute_source_health(storage)
    state_path.parent.mkdir(parents=True, exist_ok=True)
    state_path.write_text(
        json.dumps(summary, indent=2) + "\n", encoding="utf-8"
    )
    return summary
