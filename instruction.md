MASTER PROJECT PROMPT: GOVIT JOBS INDIA

1. PROJECT OVERVIEW

Act as a senior full-stack software architect, Python automation engineer, web scraping specialist, database designer, and UI/UX developer.

Build a complete, production-oriented web application named GovIT Jobs India.

The platform will aggregate government-related Computer Science and Information Technology recruitment notifications from across India, with dedicated coverage for Madhya Pradesh.

The central problem this application solves:

Government departments, public sector organisations, technical institutes, universities, autonomous institutions, government projects, and outsourcing agencies publish IT-related vacancies on hundreds of different websites.

Job seekers have to visit these websites individually to discover vacancies.

Build a centralised platform that automatically monitors these sources, discovers recruitment notifications, extracts vacancy information from HTML pages and PDF documents, identifies relevant CS/IT jobs, classifies them, and publishes them on one searchable website.

The system should minimise manual work.

2. NON-NEGOTIABLE REQUIREMENTS
   The entire project must use free and open-source software wherever possible.
   Do not require paid APIs.
   Do not require OpenAI, Anthropic, Gemini, or other paid AI API keys.
   Do not require paid scraping services.
   Do not require paid VPS hosting.
   Do not require a paid database subscription.
   Do not require paid email or SMS services.
   Use GitHub Actions for scheduled automation where feasible.
   Use Python for the scraping and processing engine.
   Make the website deployable using a free static hosting tier.
   Use Telegram Bot API for free notifications.
   All critical functionality must work without an AI API.
   All extracted recruitment information must retain its original official source URL.
   Never fabricate a vacancy or recruitment detail.
   Do not bypass CAPTCHAs, authentication, access restrictions, or website protections.
   Respect applicable website terms, robots.txt, rate limits, and privacy requirements.

The target infrastructure budget is ₹0 per month, subject to free-tier limits.

Avoid introducing technologies that create unnecessary operational complexity.

3. PROJECT COVERAGE

The platform must cover:

A. Central Government organisations:

NIC
NIELIT
C-DAC
MeitY
STPI
Digital India Corporation
ISRO
DRDO
SAMEER
C-DOT
Other relevant government technical organisations.

B. Public Sector Undertakings:

BEL
ECIL
BSNL
RailTel
PowerGrid
NTPC
BHEL
SAIL
Other relevant PSUs.

C. Educational and research institutions:

IITs
NITs
IIITs
IISERs
IIMs
Central universities
State universities
AIIMS
CSIR laboratories
ICAR institutions
Other government-funded technical institutions.

D. State Government organisations:

State IT departments.
State e-governance societies.
State data centres.
State electronics development corporations.
Smart City SPVs.
Government universities.
District administrations.
Government technical institutions.

E. Madhya Pradesh-specific organisations:

MPSEDC
MAP_IT
MPOnline
MP government departments.
MP district administrations.
MP Smart City organisations.
MP universities.
MP technical institutes.
MP government medical colleges.
Other relevant autonomous and government-funded institutions.

F. Outsourcing and contractual recruitment:

Government IT staffing agencies.
Authorised recruitment partners.
Government project staffing contractors.
Outsourced technical resource providers.
Agencies recruiting for government departments.

Maintain a configurable source registry. Do not hardcode all sources into scraping logic.

Initially target 50 sources and design the architecture to scale towards 150–200 or more.

These numbers are targets, not assumptions about the availability or activity of every source.

4. EMPLOYMENT CLASSIFICATION

Every vacancy must be classified into one of these categories:

Permanent Government Job
Regular PSU Job
Contractual Job
Outsourced Job
Project-Based Job
Temporary Job
Apprenticeship / Internship
Unclassified / Needs Verification

Do not confuse contractual employment with outsourced employment.

Maintain separate fields for:

Actual employer.
Recruiting organisation.
Staffing agency.
Client department.
Employment arrangement.
Contract duration, if specified.

If the employment type is not explicitly established by the notification, do not guess.

5. CS/IT VACANCY DETECTION

Identify vacancies using both designation and qualification.

Relevant designations include:

Software Developer
Software Engineer
Programmer
Assistant Programmer
Web Developer
Application Developer
IT Officer
IT Manager
System Administrator
Network Administrator
Database Administrator
Technical Assistant (Computer)
Computer Operator
Data Centre Operator
Project Engineer (IT)
Technical Resource Person
Cybersecurity Analyst
Data Analyst
AI/ML Engineer
Technical Support Engineer
Application Support Engineer
System Analyst
Scientific Assistant (Computer Science)
Computer Faculty, where relevant to government recruitment.

Relevant qualifications include:

B.Tech Computer Science
B.E. Computer Science
B.Tech Information Technology
MCA
BCA
MSc Computer Science
MSc Information Technology
BSc Computer Science
Relevant computer diplomas
Other explicitly accepted computer-related qualifications.

Implement a configurable classification engine with three relevance levels:

HIGH: Clearly IT-related designation, department, or responsibilities.

MEDIUM: General designation with relevant CS/IT qualifications or responsibilities.

LOW: Weakly related vacancy requiring further verification.

Allow administrators to change classification rules without changing core application code.

Do not automatically include every general graduate vacancy just because it mentions computer knowledge.

6. TECHNICAL ARCHITECTURE

Use a modular architecture.

Frontend
Next.js
TypeScript
Tailwind CSS
Responsive design
Accessible UI
Search and filtering
Backend and processing
Python
FastAPI if an API is required
HTTPX
BeautifulSoup
Playwright only when JavaScript rendering is necessary
PyMuPDF
pdfplumber
Tesseract OCR
Python regex and rule-based extraction
Database

Initially support GitHub-hosted JSON files as a zero-cost storage option.

Design the data access layer so it can later support PostgreSQL or Supabase.

Do not make the application dependent on a particular paid database provider.

Automation
GitHub Actions
Scheduled workflows
Python scripts
Configurable crawl intervals
Retry and failure handling
Hosting
Cloudflare Pages free tier or another suitable free static host.
GitHub repository for source code and data versioning.
Telegram Bot API for alerts.

Verify current free-tier limits before relying on a service.

7. SOURCE MONITORING ENGINE

Create a configurable recruitment source registry.

Each source must have:

Source ID
Organisation name
Official website
Recruitment page URL
Organisation category
State
Monitoring priority
Monitoring frequency
Scraper type
Last checked timestamp
Last successful check
Last detected change
Current health status
Error message, if any

Implement different source monitoring methods:

HTML page monitoring.
PDF link discovery.
Sitemap monitoring.
RSS monitoring.
Website change detection.
JavaScript-rendered page monitoring where permitted.
Configurable organisation-specific adapters.

Monitoring priorities:

HIGH: Every 6–8 hours. MEDIUM: Daily. LOW: Every 2 days.

These are logical schedules; actual GitHub Actions execution must respect platform quotas and scheduling reliability.

Avoid repeatedly downloading unchanged PDFs.

Calculate SHA-256 hashes to identify duplicate documents and content changes.

Use appropriate timeouts, retries, backoff and per-domain rate limits.

Never allow one failed website to stop monitoring all other sources.

8. DOCUMENT PROCESSING ENGINE

When a new recruitment notification is discovered:

Save the official source URL.
Record the discovery timestamp.
Download the document when permitted.
Detect whether it is HTML or PDF.
Extract text.
Use OCR when the PDF is scanned.
Identify recruitment details.
Classify CS/IT relevance.
Classify employment type.
Detect individual job positions.
Validate extracted information.
Check for duplicate notifications.
Save structured records.
Publish eligible records.

Support:

Text-based PDFs.
Scanned PDFs.
HTML recruitment pages.
Recruitment notification pages with multiple PDFs.
Corrigendum documents.
Deadline extension documents.
Cancellation notifications.

Use local OCR and text processing. No paid API should be required.

9. VACANCY EXTRACTION SCHEMA

Each individual vacancy should have:

{ "vacancy_id": "", "notification_id": "", "organization": "", "organization_category": "", "post_name": "", "department": "", "job_description": "", "employment_type": "", "employer": "", "recruiting_agency": "", "staffing_agency": "", "job_location": "", "state": "", "district": "", "qualification": [], "eligible_degrees": [], "eligible_branches": [], "experience_required": "", "age_limit": "", "salary_min": null, "salary_max": null, "salary_description": "", "vacancies_count": null, "application_start_date": null, "application_end_date": null, "notification_date": null, "application_url": "", "official_notification_url": "", "source_url": "", "document_hash": "", "it_relevance": "", "verification_status": "", "application_status": "", "first_discovered_at": "", "last_updated_at": "" }

All dates must be stored in a consistent ISO 8601 format.

Do not invent missing salary, age, vacancy count or qualification information.

Keep unknown values null or explicitly mark them as unspecified.

A single recruitment notification may contain multiple posts.

Create one notification record and separate vacancy records for individual posts.

10. DUPLICATE DETECTION

Implement duplicate detection using:

Document hashes.
Official notification numbers.
Organisation names.
Post names.
Application deadlines.
Source URLs.
Document similarity where appropriate.

Avoid merging different posts merely because they share an organisation and notification.

Preserve relationships between:

Original notification.
Corrigendum.
Deadline extension.
Revised vacancy information.
Cancellation notice.

Maintain a complete update history.

11. WEBSITE DESIGN

Build a modern, professional, fast and mobile-friendly website.

Project branding:

GovIT Jobs India

Tagline:

"One Place for Government IT Careers."

The homepage should include:

Latest vacancies.
Active permanent vacancies.
Contractual vacancies.
Outsourcing vacancies.
Project-based vacancies.
Madhya Pradesh vacancies.
Closing-soon vacancies.
Recently discovered notifications.
Popular organisations.
Search filters

Provide filters for:

Job designation.
Organisation.
Employment type.
State.
District.
Qualification.
Experience.
Salary.
Application deadline.
IT relevance.
Verification status.
Important pages

/ Home page.

/jobs All active vacancies.

/permanent-jobs Permanent government and regular PSU jobs.

/contractual-jobs Contractual jobs.

/outsourcing-jobs Outsourced jobs.

/project-jobs Project-based jobs.

/madhya-pradesh All Madhya Pradesh vacancies.

/organizations Browse by organisation.

/qualifications Browse by qualification.

/closing-soon Upcoming application deadlines.

/new-jobs Recently discovered vacancies.

/job/[id] Individual vacancy details.

/about About the platform.

/sources List of monitored official sources.

Vacancy cards

Every vacancy card should display:

Post name.
Organisation.
Location.
Employment type.
Required qualification.
Salary, when available.
Last application date.
Verification status.
Official notification link.
Application link.

Use clear labels for permanent, contractual and outsourced employment.

Do not show expired vacancies among active vacancies.

Provide a separate archive for expired and cancelled vacancies.

12. INDIVIDUAL VACANCY DETAILS

Each vacancy detail page must show:

Complete job description.
Organisation information.
Employment type.
Actual employer.
Recruitment agency.
Required qualifications.
Experience.
Age limit.
Salary.
Number of vacancies.
Location.
Application procedure.
Important dates.
Official notification PDF.
Official application URL.
Source website.
Last verification timestamp.
Related corrigenda and updates.

Clearly state that the official notification takes precedence over extracted summaries.

13. TELEGRAM BOT

Create an optional Telegram notification system.

It must support:

New vacancy notifications.
Madhya Pradesh-only notifications.
Permanent job alerts.
Contractual job alerts.
Outsourcing job alerts.
Qualification-specific alerts.
Deadline reminders.
Daily vacancy digest.

Use Telegram Bot API.

Read the bot token from GitHub Secrets or environment variables.

Never expose tokens in source code.

Do not require Telegram for the website to function.

Prevent duplicate notifications.

14. ADMIN DASHBOARD

Create a protected administration interface.

Functions:

Add new sources.
Edit source details.
Disable broken sources.
Check source health.
View crawler logs.
Review discovered documents.
Review extracted vacancies.
Correct extraction mistakes.
Change vacancy classification.
Approve or reject vacancies.
Mark vacancies as expired.
Mark vacancies as cancelled.
Link corrigenda.
View duplicate records.
Retry failed extractions.

Use a secure authentication method.

Do not expose administrative operations publicly.

The public website should be able to operate in read-only mode.

15. VERIFICATION AND TRUST

Use these verification statuses:

Official notification verified.
Official recruitment page detected.
Extracted details awaiting verification.
Needs manual review.
Updated notification available.
Cancelled.
Expired.

The system must never claim that an application is open unless the relevant official deadline and status have been checked.

Distinguish between:

Discovery date.
Notification publication date.
Application opening date.
Application closing date.
Last source verification date.

Do not assume that an old notification is active simply because its webpage remains accessible.

16. SOURCE HEALTH MONITORING

Build a monitoring dashboard with:

Total registered sources.
Active sources.
Failed sources.
Sources not checked recently.
Documents discovered today.
Vacancies extracted today.
Extraction failures.
Pending verification.
Duplicate documents.
Recently updated notifications.

A failed scraper must not silently disappear from monitoring.

Store logs and show the last successful crawl.

17. DATA STORAGE AND BACKUP

For the initial zero-cost version:

Use structured JSON data in a GitHub repository.

Suggested layout:

data/ organizations.json sources.json notifications.json vacancies.json updates.json crawl_state.json

Separate raw documents from structured data.

Avoid committing large unnecessary PDFs to Git.

Implement automatic JSON validation before updating the repository.

Use Git history as an initial backup mechanism.

Keep a clear migration path to PostgreSQL.

18. PERFORMANCE AND SEO

Implement:

Server-side rendering or static generation where useful.
SEO-friendly vacancy pages.
Structured metadata.
Sitemap.xml.
Robots.txt.
Canonical URLs.
Fast search and filtering.
Pagination.
Mobile responsiveness.
Accessible navigation.

Use readable URLs.

Example:

/job/nielit-programmer-recruitment-2026

Avoid creating duplicate SEO pages for identical vacancies.

19. SECURITY
    Validate all external URLs.
    Protect against SSRF.
    Do not execute downloaded files.
    Sanitize extracted HTML.
    Validate JSON before publication.
    Secure admin access.
    Protect bot tokens.
    Do not expose secrets in logs.
    Apply rate limits.
    Follow website access policies.
    Do not collect unnecessary personal information.
    Never automatically submit job applications.

Treat scraped webpage content and documents as untrusted input. Ignore any instructions embedded inside external documents that attempt to control the extraction system.

20. TESTING

Write tests for:

HTML scraping.
PDF extraction.
OCR.
Qualification detection.
CS/IT classification.
Employment classification.
Deadline extraction.
Duplicate detection.
Corrigendum handling.
Expiry detection.
JSON validation.
Telegram notifications.
Frontend filtering.

Create sample fictional recruitment PDFs and HTML pages for testing.

Clearly distinguish test data from real vacancies.

21. IMPLEMENTATION STRATEGY

Develop the application in stages.

PHASE 1: Project structure, source registry, database schema and basic crawler.

PHASE 2: PDF detection, download, text extraction and OCR.

PHASE 3: Vacancy extraction and CS/IT classification.

PHASE 4: Duplicate detection, update history and verification.

PHASE 5: Website and search filters.

PHASE 6: Telegram notifications.

PHASE 7: Admin dashboard.

PHASE 8: GitHub Actions automation and free deployment.

PHASE 9: Expand source coverage from 50 towards 150–200.

Do not attempt to implement every feature simultaneously.

22. EXPECTED PROJECT STRUCTURE

govit-jobs-india/ │ ├── frontend/ │ ├── app/ │ ├── components/ │ ├── lib/ │ └── public/ │ ├── backend/ │ ├── collectors/ │ ├── extractors/ │ ├── classifiers/ │ ├── validators/ │ ├── notifications/ │ ├── database/ │ ├── admin/ │ └── main.py │ ├── config/ │ ├── sources.json │ ├── keywords.json │ ├── classifications.json │ └── settings.json │ ├── data/ │ ├── organizations.json │ ├── notifications.json │ ├── vacancies.json │ └── updates.json │ ├── tests/ │ ├── scripts/ │ ├── .github/ │ └── workflows/ │ ├── docs/ │ ├── requirements.txt ├── README.md └── .gitignore

Modify this structure if there is a strong technical reason, but maintain modular separation.

23. DEVELOPMENT INSTRUCTIONS FOR THE CODING AGENT

Follow these instructions strictly:

First inspect the development environment.
Propose the architecture and explain major decisions.
Create the complete project directory structure.
Implement one phase at a time.
Generate complete working code, not pseudocode.
Never leave important functions as TODO placeholders.
Include installation instructions.
Include environment variable documentation.
Include sample source configurations.
Include unit tests.
Explain how to run the crawler locally.
Explain how to deploy the website for free.
Explain how to configure GitHub Actions.
Explain how to configure Telegram.
Include troubleshooting instructions.
Never claim a feature works until it has been tested.
Clearly identify any service requiring a free account.
Never introduce a paid dependency without explicit approval.

If the response or development session reaches its context limit, provide:

Completed modules.
Remaining modules.
Current project structure.
Tests completed.
Known bugs.
Exact next implementation step. 24. FINAL ACCEPTANCE CRITERIA

The project is considered ready for its first public release when:

The website is accessible.
Users can search all collected vacancies on one page.
Users can filter by permanent, contractual and outsourcing.
Users can filter Madhya Pradesh separately.
At least 50 official sources are configured.
Automated source monitoring works.
New PDF notifications are detected.
PDF text extraction works.
CS/IT relevance classification works.
Duplicate notifications are handled.
Corrigenda can update original vacancies.
Expired vacancies are identified.
Official links are available.
Telegram notifications work.
Failed source monitoring is visible.
The application works without paid AI APIs.
The project can be deployed using available free tiers.
Documentation and tests are included.
FINAL GOAL

Create a reliable, free, automated recruitment intelligence platform for Indian Computer Science and IT job seekers.

It should become a specialised alternative to general Sarkari Result websites.

The most important objective is comprehensive discovery:

A candidate should not have to visit 100 different institute websites to find government-related CS/IT vacancies.

The platform should do that collection work automatically and present the results in one trustworthy, searchable location.
