# GovIT Jobs India — Technical Decisions

## D001: Zero-Cost Stack (2026-11-27)
- **Decision:** Use Python 3.9+, Next.js (static export), GitHub Actions, Git-hosted JSON (`data/*.json`), Cloudflare Pages free tier, and Telegram Bot API.
- **Reason:** Meets the ₹0/month budget with zero paid APIs, paid databases, or paid scraping services.

## D002: Storage Abstraction Layer (2026-11-27)
- **Decision:** Define an abstract `StorageBackend` in `backend/database/base.py` with `JsonStorageBackend` as the initial implementation.
- **Reason:** Allows migrating to PostgreSQL/Supabase later without modifying collectors, extractors, or validators.

## D003: Schema Validation with Pydantic v2 (2026-11-27)
- **Decision:** Use `pydantic>=2.0` models for `Organization`, `Source`, `Notification`, and `Vacancy` with strict enums and ISO 8601 date validation.
- **Reason:** Prevents malformed or fabricated fields from entering `data/*.json` and enforces `null` for unspecified values.

## D004: Local-Only Rule-Based Processing (2026-11-27)
- **Decision:** Use regex, keyword tables (`config/keywords.json`), and local OCR (`Tesseract`) instead of external LLM APIs.
- **Reason:** Guarantees zero API cost and deterministic, auditable extraction.
