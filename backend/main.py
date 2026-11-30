"""CLI entry point for GovIT Jobs India backend."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Dict, List, Optional

from backend.admin.health import save_crawl_state
from backend.collectors.html_monitor import SourceMonitor
from backend.collectors.http_client import SafeHttpClient
from backend.database.json_store import JsonStorageBackend
from backend.database.schemas import Source
from backend.logger import get_logger
from backend.notifications.telegram_bot import TelegramConfig, TelegramNotifier
from backend.pipeline import reprocess_stored_notifications, run_full_pipeline

ROOT_DIR = Path(__file__).resolve().parent.parent
CONFIG_DIR = ROOT_DIR / "config"
DATA_DIR = ROOT_DIR / "data"


def load_settings(config_dir: Path = CONFIG_DIR) -> Dict:
    return json.loads((config_dir / "settings.json").read_text(encoding="utf-8"))


def load_configured_sources(config_dir: Path = CONFIG_DIR) -> List[Source]:
    data = json.loads((config_dir / "sources.json").read_text(encoding="utf-8"))
    return [Source.model_validate(item) for item in data.get("sources", [])]


def _build_http_client(settings: Dict) -> SafeHttpClient:
    crawler_cfg = settings.get("crawler", {})
    return SafeHttpClient(
        timeout_seconds=crawler_cfg.get("request_timeout_seconds", 20),
        max_retries=crawler_cfg.get("max_retries", 3),
        backoff_factor=crawler_cfg.get("backoff_factor", 1.5),
        per_domain_delay_seconds=crawler_cfg.get("per_domain_delay_seconds", 2.0),
        user_agent=crawler_cfg.get("user_agent", "GovITJobsIndiaBot/1.0"),
        respect_robots_txt=crawler_cfg.get("respect_robots_txt", True),
    )


def validate_project(config_dir: Path = CONFIG_DIR, data_dir: Path = DATA_DIR) -> bool:
    """Validate config JSON files and data JSON files against schemas."""
    logger = get_logger("govit.cli")
    for cfg in ("settings.json", "keywords.json", "classifications.json"):
        json.loads((config_dir / cfg).read_text(encoding="utf-8"))
    configured_sources = load_configured_sources(config_dir)

    store = JsonStorageBackend(data_dir)
    orgs = store.load_organizations()
    sources = store.load_sources()
    notifs = store.load_notifications()
    vacancies = store.load_vacancies()
    logger.info(
        "Validation passed | configured_sources=%d orgs=%d sources=%d notifications=%d vacancies=%d",
        len(configured_sources),
        len(orgs),
        len(sources),
        len(notifs),
        len(vacancies),
    )
    return True


def run_crawl(
    config_dir: Path = CONFIG_DIR,
    data_dir: Path = DATA_DIR,
    force: bool = False,
) -> Dict[str, int]:
    """Run the source monitoring engine across configured sources."""
    client = _build_http_client(load_settings(config_dir))
    try:
        monitor = SourceMonitor(JsonStorageBackend(data_dir), client)
        return monitor.run(load_configured_sources(config_dir), force=force)
    finally:
        client.close()


def main(argv: Optional[List[str]] = None) -> int:
    parser = argparse.ArgumentParser(description="GovIT Jobs India Backend CLI")
    parser.add_argument("--validate", action="store_true", help="Validate configs and data")
    parser.add_argument("--crawl", action="store_true", help="Run source monitoring engine")
    parser.add_argument("--pipeline", action="store_true", help="Run full crawl, extract, and classify pipeline")
    parser.add_argument("--reprocess", action="store_true", help="Re-extract and re-classify stored notifications")
    parser.add_argument("--force", action="store_true", help="Ignore crawl frequency intervals")
    parser.add_argument("--notify", action="store_true", help="Send Telegram notifications")
    parser.add_argument("--dry-run", action="store_true", help="Run notifications without sending")
    parser.add_argument("--health", action="store_true", help="Print and save source health")
    args = parser.parse_args(argv)

    settings = load_settings()
    log_cfg = settings.get("logging", {})
    logger = get_logger(
        "govit",
        level=log_cfg.get("level", "INFO"),
        log_file=ROOT_DIR / log_cfg.get("log_file", "logs/govit.log"),
    )

    if args.validate:
        try:
            validate_project()
            return 0
        except Exception as exc:
            logger.error("Validation failed: %s", exc)
            return 1

    if args.crawl:
        summary = run_crawl(force=args.force)
        health = save_crawl_state(JsonStorageBackend(DATA_DIR), DATA_DIR / "crawl_state.json")
        logger.info("Crawl summary: %s | health=%s", summary, health)
        return 0

    if args.pipeline or args.reprocess:
        keywords_cfg = json.loads((CONFIG_DIR / "keywords.json").read_text(encoding="utf-8"))
        classifications_cfg = json.loads(
            (CONFIG_DIR / "classifications.json").read_text(encoding="utf-8")
        )
        client = _build_http_client(settings)
        try:
            if args.pipeline:
                summary = run_full_pipeline(
                    storage=JsonStorageBackend(DATA_DIR),
                    client=client,
                    configured_sources=load_configured_sources(CONFIG_DIR),
                    keywords_cfg=keywords_cfg,
                    classifications_cfg=classifications_cfg,
                    force=args.force,
                    reprocess=args.reprocess,
                )
            else:
                summary = reprocess_stored_notifications(
                    storage=JsonStorageBackend(DATA_DIR),
                    client=client,
                    configured_sources=load_configured_sources(CONFIG_DIR),
                    keywords_cfg=keywords_cfg,
                    classifications_cfg=classifications_cfg,
                )
            save_crawl_state(JsonStorageBackend(DATA_DIR), DATA_DIR / "crawl_state.json")
            logger.info("Pipeline summary: %s", summary)
        finally:
            client.close()
        return 0

    if args.health:
        health = save_crawl_state(JsonStorageBackend(DATA_DIR), DATA_DIR / "crawl_state.json")
        logger.info("Source health: %s", health)
        return 0

    if args.notify:
        store = JsonStorageBackend(DATA_DIR)
        notifier = TelegramNotifier(
            config=TelegramConfig.from_env(),
            sent_state_path=DATA_DIR / "telegram_sent.json",
            dry_run=args.dry_run,
        )
        try:
            vacancies = store.load_vacancies()
            res = notifier.notify_new_vacancies(vacancies)
            reminders = notifier.send_deadline_reminders(vacancies)
            logger.info("Notification summary: %s reminders=%d", res, reminders)
        finally:
            notifier.close()
        return 0

    parser.print_help()
    return 0


if __name__ == "__main__":
    sys.exit(main())
