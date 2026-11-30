# GovIT Jobs India

> "One Place for Government IT Careers."

A free, open-source platform that aggregates Computer Science and Information Technology (CS/IT) recruitment notifications from Indian government departments, PSUs, research institutes, and Madhya Pradesh state/outsourced agencies.

## Architecture
- **Backend (`backend/`)**: Python 3.9+ modular pipeline (`collectors`, `extractors`, `classifiers`, `validators`, `notifications`, `database`, `admin`)
- **Storage (`data/`)**: Git-versioned JSON files behind a `StorageBackend` abstraction (PostgreSQL/Supabase-ready)
- **Config (`config/`)**: Configurable source registry, CS/IT keywords, classification rules, and crawler settings
- **Frontend (`frontend/`)**: Next.js + TypeScript + Tailwind CSS static site (Phase 5)

## Setup (Phase 1)

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Verify Phase 1

```bash
.venv/bin/pytest -v
.venv/bin/python -m backend.main --validate
```

## Environment Variables
No secrets are required for Phase 1. Future phases will use:
- `TELEGRAM_BOT_TOKEN` (Phase 6, optional)
- `TELEGRAM_CHAT_ID` (Phase 6, optional)
- `ADMIN_TOKEN` (Phase 7, optional)
