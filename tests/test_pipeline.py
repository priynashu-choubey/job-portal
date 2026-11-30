"""End-to-end integration test for the full pipeline."""

from __future__ import annotations

import json
from pathlib import Path

import fitz
import httpx

from backend.collectors.http_client import SafeHttpClient
from backend.database.json_store import JsonStorageBackend
from backend.database.schemas import EmploymentType, ITRelevance, Source
from backend.main import CONFIG_DIR
from backend.pipeline import run_full_pipeline


def _make_pdf(lines: list[str]) -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    y = 72
    for line in lines:
        page.insert_text((72, y), line, fontsize=11)
        y += 18
    data = doc.tobytes()
    doc.close()
    return data


def test_full_pipeline_crawl_extract_classify_and_dedup(tmp_path: Path) -> None:
    it_pdf = _make_pdf([
        "MPSEDC Recruitment Notification",
        "Post: Assistant Programmer",
        "Qualification: B.Tech Computer Science or MCA",
        "Engagement on contractual basis for 2 years",
        "Total Vacancies: 2",
        "Location: Bhopal, Madhya Pradesh",
        "Last Date: 31/12/2026",
    ])
    non_it_pdf = _make_pdf([
        "General Administration Notice",
        "Post: Lower Division Clerk",
        "Qualification: 12th Pass with basic computer knowledge",
    ])

    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if url.endswith("/robots.txt"):
            return httpx.Response(200, text="User-agent: *\nAllow: /\n")
        if url == "https://mpsedc.mp.gov.in/recruitments":
            return httpx.Response(
                200,
                headers={"content-type": "text/html"},
                text=(
                    '<a href="/it_notice.pdf">Assistant Programmer</a>'
                    '<a href="/clerk_notice.pdf">Clerk Notice</a>'
                ),
            )
        if url == "https://mpsedc.mp.gov.in/it_notice.pdf":
            return httpx.Response(200, headers={"content-type": "application/pdf"}, content=it_pdf)
        if url == "https://mpsedc.mp.gov.in/clerk_notice.pdf":
            return httpx.Response(200, headers={"content-type": "application/pdf"}, content=non_it_pdf)
        return httpx.Response(404)

    keywords_cfg = json.loads((CONFIG_DIR / "keywords.json").read_text(encoding="utf-8"))
    classifications_cfg = json.loads(
        (CONFIG_DIR / "classifications.json").read_text(encoding="utf-8")
    )
    source = Source(
        source_id="mpsedc-mp",
        organization_name="MPSEDC",
        official_website="https://mpsedc.mp.gov.in",
        recruitment_page_url="https://mpsedc.mp.gov.in/recruitments",
        organization_category="State Government",
        state="Madhya Pradesh",
    )

    store = JsonStorageBackend(tmp_path / "data")
    client = SafeHttpClient(
        per_domain_delay_seconds=0.0,
        transport=httpx.MockTransport(handler),
        sleeper=lambda _: None,
    )

    summary = run_full_pipeline(
        storage=store,
        client=client,
        configured_sources=[source],
        keywords_cfg=keywords_cfg,
        classifications_cfg=classifications_cfg,
        force=True,
    )
    assert summary["discovered"] == 2
    assert summary["vacancies_added"] == 1  # Clerk filtered out

    vacancies = store.load_vacancies()
    assert len(vacancies) == 1
    assert vacancies[0].post_name == "Assistant Programmer"
    assert vacancies[0].it_relevance == ITRelevance.HIGH
    assert vacancies[0].employment_type == EmploymentType.CONTRACTUAL
    assert vacancies[0].state == "Madhya Pradesh"

    # Re-run must not duplicate
    summary2 = run_full_pipeline(
        storage=store,
        client=client,
        configured_sources=[source],
        keywords_cfg=keywords_cfg,
        classifications_cfg=classifications_cfg,
        force=True,
    )
    assert summary2["vacancies_added"] == 0
    assert summary2["total_vacancies"] == 1

    # Reprocess mode must refresh extracted fields cleanly without duplicating
    re_summary = run_full_pipeline(
        storage=store,
        client=client,
        configured_sources=[source],
        keywords_cfg=keywords_cfg,
        classifications_cfg=classifications_cfg,
        force=True,
        reprocess=True,
    )
    assert re_summary["reprocessed_notifications"] == 2
    assert re_summary["total_vacancies"] == 1
    assert store.load_vacancies()[0].application_end_date == "2026-12-31"
    client.close()
