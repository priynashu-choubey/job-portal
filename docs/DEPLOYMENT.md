# GovIT Jobs India — Free Online Hosting & Operations Guide

## 1. Free-Tier Architecture (₹0/month)
- **GitHub Repository & Actions**:
  - Public repos get unlimited GitHub Actions minutes; private repos include 2,000 free minutes/month.
  - `.github/workflows/crawl-and-notify.yml` runs every 6 hours (`0 */6 * * *`), installs Tesseract OCR, crawls `config/sources.json`, updates `data/*.json`, validates schemas, sends optional Telegram alerts, and commits changes back to Git.
- **Frontend Static Hosting (choose one free option)**:
  - **Option A — Cloudflare Pages** (recommended for root `/` domain & unlimited bandwidth): 500 free builds/month.
  - **Option B — GitHub Pages** (zero external accounts needed): `.github/workflows/deploy-pages.yml` builds with automatic `NEXT_PUBLIC_BASE_PATH` and redeploys automatically both on pushes and after each scheduled crawl.
  - **Option C — Vercel Hobby** (free personal tier): root directory `frontend`, output `out`.
- **Telegram Bot API (optional)**: Free alerts via GitHub Actions Secrets.

---

## 2. Step-by-Step Setup to Go Live

### Step 1: Create initial commit & push to GitHub (`main` branch)
```bash
git checkout -B main
git add .
git commit -m "feat: initial GovIT Jobs India directory"
# Create a new GitHub repo (e.g. govit-jobs-india), then:
git remote add origin https://github.com/<your-username>/govit-jobs-india.git
git push -u origin main
```

### Step 2A: Host on Cloudflare Pages (Recommended)
1. Open **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Select your `govit-jobs-india` repository (`main` branch).
3. Build configuration:
   - **Root directory**: `frontend`
   - **Build command**: `npm run build`
   - **Build output directory**: `out`
   - **Environment variable (optional)**: `NEXT_PUBLIC_SITE_URL=https://<your-site>.pages.dev`
4. Deploy. Every push and every 6-hour `data/` commit from GitHub Actions automatically triggers a fresh static rebuild.

### Step 2B: Host on GitHub Pages (Alternative, 100% inside GitHub)
1. In your GitHub repo: **Settings → Pages → Build and deployment → Source → GitHub Actions**.
2. Run **Actions → Deploy Static Site to GitHub Pages → Run workflow** (or push a commit to `main`).
3. Your site goes live at `https://<your-username>.github.io/<repo-name>/` and automatically updates after each 6-hour crawl.

### Step 3: Optional Telegram Channel Alerts
In **GitHub Repo → Settings → Secrets and variables → Actions**, add:
- `TELEGRAM_BOT_TOKEN` (from `@BotFather`)
- `TELEGRAM_CHAT_ID` (main channel/group ID, e.g. `-100...`)
- `TELEGRAM_MP_CHAT_ID` (optional Madhya Pradesh channel ID)

---

## 3. Local Operations & Verification
```bash
# Validate configs and JSON data
.venv/bin/python -m backend.main --validate

# Run full crawl, extract, and classify pipeline
.venv/bin/python -m backend.main --pipeline --force

# Test Telegram alerts safely in dry-run mode
.venv/bin/python -m backend.main --notify --dry-run

# Run full backend test suite
.venv/bin/pytest -v

# Typecheck and build static frontend (outputs to frontend/out/)
npm --prefix frontend run typecheck
npm --prefix frontend run build
```

## 4. Troubleshooting
- **GitHub Pages job fails on first push**: Ensure **Settings → Pages → Source** is set to **GitHub Actions** first, or disable `deploy-pages.yml` if using Cloudflare Pages exclusively.
- **`next build` fails on `browserslist`**: Keep `"browserslist": ["defaults"]` in `frontend/package.json`.
- **OCR skipped locally on scanned PDFs**: Install Tesseract (`brew install tesseract` on macOS).
- **A source shows `Failed` or `Degraded`**: Check `data/sources.json` (`error_message`) and `logs/govit.log`.
