# GovIT Jobs India — Tasks

## Phase 1: Foundation (Completed)
- [x] Inspect local development environment
- [x] Create project directory structure
- [x] Implement Pydantic schemas (`Organization`, `Source`, `Notification`, `Vacancy`)
- [x] Implement `StorageBackend` interface and `JsonStorageBackend`
- [x] Implement structured logging system
- [x] Create configuration files (`sources.json`, `keywords.json`, `classifications.json`, `settings.json`)
- [x] Initialize empty data files (`data/*.json`)
- [x] Create `backend/main.py` CLI entry point
- [x] Write and run Phase 1 unit tests

## Phase 2: Source Monitoring Engine (Completed)
- [x] Implement SSRF/URL validator and per-domain rate limiter
- [x] Implement HTML monitor and PDF link discoverer
- [x] Implement SHA-256 change detection
- [x] Configure 10 example sources and test against sample fixtures

## Phase 3: Document Extraction Engine (Completed)
- [x] Implement PyMuPDF and pdfplumber text extraction
- [x] Implement scanned PDF detection and Tesseract OCR fallback
- [x] Implement date, qualification, salary, age, location, and vacancy count extractors

## Phase 4: Classification Engine (Completed)
- [x] Implement configurable CS/IT relevance classifier (`HIGH`, `MEDIUM`, `LOW`)
- [x] Implement employment type classifier

## Phase 5: Website (Next.js + TypeScript + Tailwind CSS) (Completed)
- [x] Scaffold Next.js static export app
- [x] Build all pages, search, filters, pagination, and vacancy detail view

## Phase 6: Telegram Notifications (Completed)
- [x] Implement Telegram Bot API notifier with dry-run mode and duplicate prevention

## Phase 7: Free Deployment & Review (Completed)
- [x] Configure GitHub Actions workflows, GitHub Pages deployment, and Cloudflare Pages hosting guide
- [x] Implement source health monitoring (`backend/admin/health.py`)
- [x] Write deployment & troubleshooting guides (`docs/DEPLOYMENT.md`)
- [x] Perform full code review and run all tests
