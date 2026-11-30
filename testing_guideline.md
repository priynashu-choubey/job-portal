1. PURPOSE

These testing guidelines define how all components of GovIT Jobs India must be tested before being accepted.

The platform aggregates government-related Computer Science and IT vacancies across India, including Madhya Pradesh.

The most important responsibilities are:

Discover genuine recruitment notifications.
Extract correct information from HTML and PDF documents.
Identify relevant CS/IT vacancies.
Correctly classify permanent, contractual and outsourced employment.
Detect application deadlines and subsequent amendments.
Prevent duplicate and fabricated vacancies.
Publish accurate information with official source links.
Maintain reliable automated monitoring.

The system must prioritise data accuracy and reliability over the number of vacancies collected.

2. GOLDEN TESTING RULES

Every AI-generated code change must follow these rules:

Never consider code complete merely because it runs.
Never claim a test passed without executing it.
Never fabricate test results.
Never use fictional vacancies as real production data.
Never publish extracted information without validating required fields.
Never overwrite working functionality without testing existing dependencies.
Never remove existing tests to make a test suite pass.
Never ignore failed tests without documenting the reason.
Never hardcode credentials or tokens.
Never use paid APIs or services in testing.
Every important bug must have a regression test.
Test both successful and unsuccessful scenarios.
Use fictional fixtures for testing extraction logic.
Use real official recruitment notifications for independent accuracy verification.
Preserve previous working functionality. 3. TESTING LEVELS

Every module must undergo the following testing levels.

Level 1: Unit Testing

Test individual functions independently.

Examples:

PDF text extraction.
Date extraction.
Qualification detection.
Employment classification.
IT keyword matching.
Duplicate detection.
JSON validation.

Use pytest.

Level 2: Integration Testing

Test whether modules work together.

Examples:

Website crawler discovers a PDF.
PDF extractor reads the document.
Vacancy extractor generates structured JSON.
Classification engine identifies CS/IT relevance.
Database saves the vacancy.
Level 3: End-to-End Testing

Test the complete workflow.

Example:

Official recruitment webpage → PDF discovery → PDF download → Text extraction → Vacancy identification → Classification → Validation → Database storage → Website publication → Telegram notification.

Level 4: Real-World Verification

Compare the platform's output with the original official recruitment notification.

Verify:

Job designation.
Qualification.
Salary.
Employment type.
Application dates.
Location.
Official application link.
Corrigendum and updates.

Passing software tests does not automatically establish that a real vacancy is correctly represented.

4. SOURCE MONITORING TESTS

Test every scraper independently.

Required test cases:

Website is accessible.
Website is unavailable.
Website returns HTTP 404.
Website returns HTTP 500.
Recruitment page has no vacancies.
Recruitment page contains new notification.
Recruitment
