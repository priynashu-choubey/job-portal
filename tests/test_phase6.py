"""Phase 6 tests for Telegram notification integration."""

from __future__ import annotations

import json
from datetime import date
from pathlib import Path

import httpx

from backend.database.schemas import EmploymentType, ITRelevance, Vacancy
from backend.notifications.telegram_bot import TelegramConfig, TelegramNotifier


def _make_vacancy(
    vid: str,
    state: str = "Madhya Pradesh",
    emp: EmploymentType = EmploymentType.PERMANENT,
    end_date: str = "2026-11-29",
) -> Vacancy:
    return Vacancy(
        vacancy_id=vid,
        notification_id=f"n-{vid}",
        organization="MPSEDC",
        organization_category="State Government",
        post_name="Programmer",
        employment_type=emp,
        state=state,
        qualification=["B.Tech CS"],
        application_end_date=end_date,
        official_notification_url="https://mpsedc.mp.gov.in/notice.pdf",
        source_url="https://mpsedc.mp.gov.in/jobs",
        document_hash="hash123",
        it_relevance=ITRelevance.HIGH,
        first_discovered_at="2026-11-27T10:00:00",
        last_updated_at="2026-11-27T10:00:00",
    )


def test_telegram_config_from_env(monkeypatch) -> None:
    monkeypatch.delenv("TELEGRAM_BOT_TOKEN", raising=False)
    monkeypatch.delenv("TELEGRAM_CHAT_ID", raising=False)
    assert TelegramConfig.from_env() is None

    monkeypatch.setenv("TELEGRAM_BOT_TOKEN", "secret-token-123")
    monkeypatch.setenv("TELEGRAM_CHAT_ID", "-10012345")
    monkeypatch.setenv("TELEGRAM_MP_CHAT_ID", "-10099999")
    cfg = TelegramConfig.from_env()
    assert cfg is not None
    assert cfg.bot_token == "secret-token-123"
    assert cfg.mp_chat_id == "-10099999"


def test_dry_run_mode_makes_no_http_requests(tmp_path: Path) -> None:
    called = False

    def handler(_request: httpx.Request) -> httpx.Response:
        nonlocal called
        called = True
        return httpx.Response(200, json={"ok": True})

    notifier = TelegramNotifier(
        config=None,
        sent_state_path=tmp_path / "sent.json",
        dry_run=True,
        transport=httpx.MockTransport(handler),
    )
    res = notifier.notify_new_vacancies([_make_vacancy("v1")])
    assert called is False
    assert res["sent"] == 1
    assert not (tmp_path / "sent.json").exists()
    notifier.close()


def test_live_alerts_mp_channel_digest_and_deduplication(tmp_path: Path) -> None:
    sent_payloads: list[dict] = []

    def handler(request: httpx.Request) -> httpx.Response:
        sent_payloads.append(json.loads(request.content.decode("utf-8")))
        return httpx.Response(200, json={"ok": True})

    cfg = TelegramConfig(bot_token="tok", chat_id="-1001", mp_chat_id="-1002")
    notifier = TelegramNotifier(
        config=cfg,
        sent_state_path=tmp_path / "sent.json",
        dry_run=False,
        transport=httpx.MockTransport(handler),
    )

    vac_mp = _make_vacancy("v-mp", state="Madhya Pradesh", emp=EmploymentType.CONTRACTUAL)
    vac_all = _make_vacancy("v-all", state="All India", emp=EmploymentType.OUTSOURCED)

    res1 = notifier.notify_new_vacancies([vac_mp, vac_all])
    assert res1 == {"sent": 2, "mp_sent": 1, "skipped_duplicate": 0}
    assert len(sent_payloads) == 3  # 2 main + 1 MP channel

    # Re-running must skip duplicates
    res2 = notifier.notify_new_vacancies([vac_mp, vac_all])
    assert res2 == {"sent": 0, "mp_sent": 0, "skipped_duplicate": 2}
    assert len(sent_payloads) == 3

    # Deadline reminders (within 3 days of 2026-11-27)
    reminders = notifier.send_deadline_reminders(
        [vac_mp], days_threshold=3, today=date(2026, 11, 27)
    )
    assert reminders == 1
    assert notifier.send_deadline_reminders(
        [vac_mp], days_threshold=3, today=date(2026, 11, 27)
    ) == 0

    # Daily digest once per day
    assert notifier.send_daily_digest([vac_mp, vac_all], digest_date="2026-11-27") is True
    assert notifier.send_daily_digest([vac_mp, vac_all], digest_date="2026-11-27") is False
    notifier.close()
