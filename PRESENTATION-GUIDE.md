# SpendIQ | Presentation guide

## One-sentence pitch
SpendIQ is a consent-led spending intelligence prototype that helps a bank understand purchase behaviour, evaluate hypothetical reward products, and give customers explainable card comparisons.

## The business problem
Customers spend differently, while generic reward offers may be poorly aligned with their purchases. A bank can explore anonymized/aggregated category trends and evaluate reward costs before testing an offer. This prototype uses only synthetic data and does not claim actual customer insights, profitability or regulatory compliance.

## Five-minute demonstration
**0:00–0:45 | Introduce the problem**
"Imagine two customers: one spends mainly on groceries and recurring bills, while the other spends on travel. A single generic rewards offer may not give each customer the same value. SpendIQ demonstrates how spending data can inform transparent reward comparisons and bank-side product analysis."

**0:45–1:45 | Executive overview**
Open http://localhost:3000 (the bank executive overview opens by default).
- Point out the synthetic cohort, consent count, spending volume, and average purchase.
- Show category share, monthly volume, customer segments, and top merchant signals.
- Explain that groups of fewer than two are excluded from the segment and product opportunity tables. This is just a basic demonstration; it is not proof of anonymity.
- Show the product opportunity table: highest positive modeled net reward match, hypothetical annual rewards, fees and net customer value.
- Use Print executive report to save a PDF from the browser, or export aggregate categories/months to CSV.

**1:45–2:45 | Product simulator**
Click Test reward scenario. The leading spending category is selected from the executive overview. Change the hypothetical rate or annual fee and click Run simulation.
Explain: observed six-month spending × 2; apply category-specific reward rates; subtract the annual fee; compare against alternative fictional cards. Gross annual reward payout is not bank profit, and top matches are not a conversion prediction. The simulator is temporary and leaves the catalogue unchanged.

**2:45–3:45 | Customer journey**
Open Customer dashboard; select Demo customer 01. Show purchases and spending breakdown. Open Card matches; compare modeled rewards and expand the category breakdown. Click Express demo interest on any card. This is voluntary and not a credit application or underwriting action. Return to Executive overview and point out the aggregate interest signal count.

**3:45–4:15 | Consent and controls**
Return to the same customer's dashboard and uncheck consent. Back in Executive overview, the profile's spending and interest signals are excluded. Restore consent after testing, and withdraw the demo interest if desired. Explain that actual financial data would require authentication, authorization, strict access controls, privacy governance and other production safeguards.

**4:15–5:00 | Technical implementation**
Show the structure in VS Code:
- SQLite: customers, transactions, cards, product_interest; indexed and parameterized SQL.
- Node.js: REST APIs, validation, persistent database.
- JavaScript: responsive dashboard, SVG charts, scenario controls, CSV exports.
- Rule-based transparent net-value model; optional independent exploratory Python k-means script.
- Seven automated tests, including integrated API, consent, transaction CRUD, product-interest flow and matching scenarios.

## Explain the differentiator
The application connects three distinct steps: observe spending patterns; evaluate product terms; offer a transparent customer comparison and collect voluntary interest. Interest is not the same as actual purchase, adoption or credit decision.

## Likely interview questions
- Why rule-based matching? Transparent and deterministic for this hypothetical reward model. ML is unnecessary for calculating published rates. K-means is available as an exploratory segmentation extension.
- Why SQLite? It allows a self-contained reproducible local demo. Larger systems could migrate to PostgreSQL; a bank needs secure, scalable infrastructure, separation of roles and auditability.
- How would you test recommendations? Unit test fees, category rates, ties, zero transactions and invalid input; integration-test persistence, consent and customer boundaries; use real-world model validation only with authorized data.
- How would you assess product performance? Track opt-in interest, actual applications and conversion with proper consent, then measure revenue and reward, acquisition, service and risk costs. These metrics are not established by this demo.
- What did you personally build? Be honest: this is an AI-assisted starter. Explain the pieces you understand and demonstrate concrete contributions you have made yourself.

## Portfolio checklist before any external presentation
- [ ] Run npm test and verify both portals at 100% browser zoom.
- [ ] Rehearse the narrative using only synthetic data.
- [ ] Make a genuine change: for example reward caps, a new scenario constraint, or a custom Power BI visualization. Add a test.
- [ ] Create a GitHub repository and commit your changes with clear attribution; omit data and any personal information.
- [ ] Do not claim affiliation with RBC, real customer data, actual profits, or production certification.

## Power BI extension
Export category data and monthly spending CSV from the executive overview. Import both CSV files into Power BI Desktop. Set Total CAD and Spending CAD as decimal/currency and Share of spending as percentage. Make a monthly volume line chart, category spending bar chart, and total spend KPI. The app exports data, but does not include a Power BI report or live Power BI connection.
