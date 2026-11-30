"""Phase 7 tests for source health monitoring and crawl_state.json."""

from __future__ import annotations

import json
from pathlib import Path

from backend.admin.health import save_crawl_state
from backend.database.json_store import JsonStorageBackend
from backend.database.schemas import HealthStatus, Source


def test_source_health_and_crawl_state(tmp_path: Path) -> None:
    store = JsonStorageBackend(tmp_path / "data")
    store.save_sources([
        Source(
            source_id="s1",
            organization_name="NIC",
            official_website="https://www.nic.in",
            recruitment_page_url="https://www.nic.in/recruitments",
            organization_category="Central Government",
            health_status=HealthStatus.HEALTHY,
            enabled=True,
        ),
        Source(
            source_id="s2",
            organization_name="MPSEDC",
            official_website="https://mpsedc.mp.gov.in",
            recruitment_page_url="https://mpsedc.mp.gov.in/recruitments",
            organization_category="State Government",
            state="Madhya Pradesh",
            health_status=HealthStatus.FAILED,
            enabled=True,
        ),
    ])

    state_file = tmp_path / "data" / "crawl_state.json"
    summary = save_crawl_state(store, state_file)
    assert summary["total_sources"] == 2
    assert summary["healthy_sources"] == 1
    assert summary["failed_sources"] == 1
    assert state_file.exists()
    loaded = json.loads(state_file.read_text(encoding="utf-8"))
    assert loaded["total_sources"] == 2
