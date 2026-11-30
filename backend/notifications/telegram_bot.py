"""Telegram Bot API notification integration with dry-run and deduplication."""

from __future__ import annotations

import json
import os
from dataclasses import dataclass
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Dict, List, Optional, Set

import httpx

from backend.database.schemas import EmploymentType, Vacancy
from backend.logger import get_logger

logger = get_logger("govit.telegram")


@dataclass
class TelegramConfig:
    bot_token: str
    chat_id: str
    mp_chat_id: Optional[str] = None

    @classmethod
    def from_env(cls) -> Optional["TelegramConfig"]:
        token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
        chat_id = os.environ.get("TELEGRAM_CHAT_ID", "").strip()
        mp_chat_id = os.environ.get("TELEGRAM_MP_CHAT_ID", "").strip() or None
        if not token or not chat_id:
            return None
        return cls(bot_token=token, chat_id=chat_id, mp_chat_id=mp_chat_id)


def format_vacancy_alert(vacancy: Vacancy, label: str = "New CS/IT Vacancy") -> str:
    """Format a single vacancy alert message preserving official URLs."""
    quals = ", ".join(vacancy.qualification) if vacancy.qualification else "See official notice"
    loc = vacancy.job_location or vacancy.state or "All India"
    deadline = vacancy.application_end_date or "Unspecified"
    return (
        f"[{label}]\n"
        f"Post: {vacancy.post_name}\n"
        f"Organization: {vacancy.organization}\n"
        f"Type: {vacancy.employment_type.value}\n"
        f"Location: {loc}\n"
        f"Qualification: {quals}\n"
        f"Last Date: {deadline}\n"
        f"Official Notice: {vacancy.official_notification_url}"
    )


def format_deadline_reminder(vacancy: Vacancy, days_left: int) -> str:
    """Format an upcoming application deadline reminder."""
    return (
        f"[Deadline Reminder: {days_left} day(s) left]\n"
        f"Post: {vacancy.post_name}\n"
        f"Organization: {vacancy.organization}\n"
        f"Last Date: {vacancy.application_end_date}\n"
        f"Official Notice: {vacancy.official_notification_url}"
    )


def format_daily_digest(vacancies: List[Vacancy], digest_date: str) -> str:
    """Format a daily summary digest of active vacancies."""
    lines = [f"[GovIT Jobs India Daily Digest - {digest_date}]", f"Total: {len(vacancies)}"]
    for v in vacancies[:15]:
        lines.append(
            f"- {v.post_name} ({v.organization}) | {v.employment_type.value} | "
            f"Deadline: {v.application_end_date or 'Unspecified'} | {v.official_notification_url}"
        )
    return "\n".join(lines)


class TelegramNotifier:
    """Sends filtered vacancy alerts via Telegram Bot API without duplicating."""

    def __init__(
        self,
        config: Optional[TelegramConfig],
        sent_state_path: Path,
        dry_run: bool = False,
        transport: Optional[httpx.BaseTransport] = None,
    ) -> None:
        self.config = config
        self.sent_state_path = Path(sent_state_path)
        self.dry_run = dry_run
        self._client = httpx.Client(timeout=15.0, transport=transport)
        self._sent_keys: Set[str] = self._load_sent_keys()

    def close(self) -> None:
        self._client.close()

    def _load_sent_keys(self) -> Set[str]:
        if not self.sent_state_path.exists():
            return set()
        try:
            data = json.loads(self.sent_state_path.read_text(encoding="utf-8"))
            return set(data) if isinstance(data, list) else set()
        except Exception:
            return set()

    def _save_sent_keys(self) -> None:
        self.sent_state_path.parent.mkdir(parents=True, exist_ok=True)
        self.sent_state_path.write_text(
            json.dumps(sorted(self._sent_keys), indent=2) + "\n",
            encoding="utf-8",
        )

    def send_message(self, text: str, chat_id: Optional[str] = None) -> bool:
        """Send a text message, or log it when in dry-run mode."""
        if self.dry_run:
            logger.info("[DRY-RUN] Telegram message:\n%s", text)
            return True
        if not self.config:
            logger.warning("Telegram credentials not configured; skipping send.")
            return False

        target_chat = chat_id or self.config.chat_id
        url = f"https://api.telegram.org/bot{self.config.bot_token}/sendMessage"
        try:
            resp = self._client.post(
                url,
                json={"chat_id": target_chat, "text": text, "disable_web_page_preview": True},
            )
            resp.raise_for_status()
            return True
        except httpx.HTTPError as exc:
            logger.error("Telegram send failed (status/network): %s", type(exc).__name__)
            return False

    def _send_once(self, key: str, text: str, chat_id: Optional[str] = None) -> bool:
        if key in self._sent_keys:
            return False
        if self.send_message(text, chat_id=chat_id):
            if not self.dry_run:
                self._sent_keys.add(key)
            return True
        return False

    def notify_new_vacancies(self, vacancies: List[Vacancy]) -> Dict[str, int]:
        """Send general, Madhya Pradesh, and category-tagged vacancy alerts."""
        counts = {"sent": 0, "mp_sent": 0, "skipped_duplicate": 0}
        for v in vacancies:
            base_key = f"{v.vacancy_id}:new"
            if base_key in self._sent_keys:
                counts["skipped_duplicate"] += 1
                continue

            tag = "New CS/IT Vacancy"
            if v.employment_type in (EmploymentType.PERMANENT, EmploymentType.PSU_REGULAR):
                tag = "Permanent / PSU CS/IT Job"
            elif v.employment_type == EmploymentType.CONTRACTUAL:
                tag = "Contractual CS/IT Job"
            elif v.employment_type == EmploymentType.OUTSOURCED:
                tag = "Outsourced CS/IT Job"

            if self._send_once(base_key, format_vacancy_alert(v, label=tag)):
                counts["sent"] += 1

            if v.state == "Madhya Pradesh" and self.config and self.config.mp_chat_id:
                mp_key = f"{v.vacancy_id}:mp"
                if self._send_once(
                    mp_key,
                    format_vacancy_alert(v, label="Madhya Pradesh CS/IT Job"),
                    chat_id=self.config.mp_chat_id,
                ):
                    counts["mp_sent"] += 1

        if not self.dry_run:
            self._save_sent_keys()
        return counts

    def send_deadline_reminders(
        self,
        vacancies: List[Vacancy],
        days_threshold: int = 3,
        today: Optional[date] = None,
    ) -> int:
        """Send reminders for vacancies closing within days_threshold days."""
        ref_date = today or datetime.now(timezone.utc).date()
        sent = 0
        for v in vacancies:
            if not v.application_end_date:
                continue
            try:
                end = date.fromisoformat(v.application_end_date)
            except ValueError:
                continue
            days_left = (end - ref_date).days
            if 0 <= days_left <= days_threshold:
                key = f"{v.vacancy_id}:deadline:{v.application_end_date}"
                if self._send_once(key, format_deadline_reminder(v, days_left)):
                    sent += 1
        if not self.dry_run:
            self._save_sent_keys()
        return sent

    def send_daily_digest(
        self, vacancies: List[Vacancy], digest_date: Optional[str] = None
    ) -> bool:
        """Send a once-per-day digest if there are vacancies."""
        if not vacancies:
            return False
        day = digest_date or datetime.now(timezone.utc).date().isoformat()
        key = f"digest:{day}"
        ok = self._send_once(key, format_daily_digest(vacancies, day))
        if not self.dry_run:
            self._save_sent_keys()
        return ok
