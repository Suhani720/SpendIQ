# SpendIQ — Spending Intelligence & Rewards Matching

A running, independent FinTech portfolio prototype that uses synthetic transactions to explore how a bank might understand spending trends and compare hypothetical rewards products. No actual bank affiliation, data or credit decisions.

## Run in VS Code / Ubuntu WSL
Requirements: Node.js 24 or newer; Python 3 is optional for exploratory clustering. No npm dependencies, Docker, external accounts, API keys or network calls are necessary.

1. Extract the ZIP, open the extracted SpendIQ folder in VS Code.
2. In the integrated terminal, run:
   ```bash
   node -v
   npm start
   ```
3. Open http://localhost:3000. If unavailable, run `PORT=3001 npm start` and open http://localhost:3001.
4. Run automated tests with `npm test`. Use `npm run dev` for watch mode.
5. For optional machine learning, while the app is running or after stopping it, run `python3 analytics/segment_customers.py`. This writes `data/segment_summary.csv`, which can be imported into Excel or Power BI Desktop. For example, make a clustered column chart showing profile count by dominant category and a matrix of average category shares by cluster. No Power BI file is included.

The database seeds 12 fictional customer profiles, 5 fictional cards and 1,728 transactions on first startup. One profile starts opted out. All dates are in July–December 2026. The local SQLite file persists edits across restarts. To reset only the demo data, stop the server and remove `data/spendiq.sqlite`; restart.

## User workflows
- Choose a synthetic customer. Review spending, monthly trends, categories and transactions.
- Add, edit, delete, search and filter purchases. Export the filtered list to CSV.
- Review the five fictional credit cards ranked by hypothetical net annual rewards.
- Change a profile's analytics consent in Customer Overview, then open Bank Analytics to see the aggregate update.
- Review category/merchant trends, customer segments and product-match counts.

## Architecture
Browser HTML/CSS/JavaScript -> JSON REST API (Node.js built-in HTTP server) -> SQLite relational database (Node built-in SQLite). The application intentionally uses built-in libraries instead of Next.js/PostgreSQL so it can run with a single command. The schema and parameterized SQL apply the same relational concepts.

| File | Responsibility |
| --- | --- |
| server.js | routing, request validation, REST endpoints, aggregate analytics |
| db.js / schema.sql | relational schema, deterministic synthetic seed |
| engine.js | integer-cent totals, recommendation ranking, rule-based segments |
| public/ | responsive UI, charts, tables, dialogs and CSV export |
| analytics/ | exploratory k-means and SQL examples |
| test/ | unit and integration tests |

## Recommendation algorithm
For each category, annualized spending = observed six-month spending × 2.
Gross rewards = sum(annualized category spending × card category reward rate), rounded to cents per category.
Net reward value = gross rewards − annual fee. Sort cards descending by net value.
All products are fictional cash-equivalent examples. The model assumes unchanged spending and full monthly repayment; it excludes interest, redemption complexity, spending caps, taxes and welcome bonuses. It does not estimate eligibility or approval. A user can inspect the reward calculation by expanding each card.

Live segmentation uses a simple threshold: if a category represents at least 30% of spending, map that category to a behavioral segment; otherwise use Balanced spender. The optional Python k-means script clusters consenting customers using category-spend shares and exports only groups of two or more. This exploratory model is not fitted or validated for actual banking and is not used for credit decisions.

## Privacy and limitations
All data is generated and fictional. Consent is enforced in aggregate bank SQL and grouping. Small segment/product counts are hidden, which is only a basic demonstration and does not guarantee anonymity. This local demo has no authentication, authorization, real account connection, encryption-at-rest controls, production threat model, external deployment or product application workflow. Anyone with local access can switch between demo profiles. Do not enter real financial or personal information. A production system would require appropriate privacy, security, consent, validation, governance and fairness measures.

## Make the project your own
This is an AI-assisted starter, not a claim that you wrote all of it independently. Understand the code, make meaningful verified contributions and describe them accurately in interviews.
Suggested improvements:
1. Add an interactive hypothetical card reward slider or annual fee scenario and unit tests.
2. Add reward caps and tiers, compare results against current uncapped calculation.
3. Port the relational schema and API to PostgreSQL, optionally using Docker.
4. Build a Power BI report using the optional clustering export and SQL analyses.
5. Add date ranges with accurate observation periods rather than hardcoded demo dates.
6. Add authentication, authorization and secure design before considering real data.

## Suggested interview demo
Explain the business problem -> show spending categories -> compare estimated reward net value -> change a transaction and see the ranking recompute -> opt out and show aggregate impact -> explain limitations. Describe your actual contributions separately from generated starter functionality.

## Version 1.1 — Card Product Simulator
The new bank portal simulator lets you choose an existing fictional card, a purchase category, a proposed reward rate, and annual fee. It compares the current and hypothetical terms across consenting customers. It reports modeled positive-net top matches, aggregate gross annual reward payouts, net customer value, and number of customers whose modeled value improves or worsens. The gross payout estimates use either an all-profile-use assumption or a top-match-only scenario; neither is a prediction of adoption or bank profitability. The simulation does not change the stored card catalogue. Bank Analytics also includes a rule-based insight section and an aggregate category CSV export compatible with Excel/Power BI.

### Update an existing installation
1. Stop the running server using Ctrl+C in your existing SpendIQ terminal.
2. Extract this update ZIP to a temporary folder.
3. Copy the contents of the extracted SpendIQ folder into your existing project folder (the one containing server.js and package.json). Accept replacement of existing source files. Do NOT delete your existing data folder; it contains your purchases.
4. Run npm test and npm start from the existing project folder, then refresh your browser.
5. Open Product simulator on the left.

## Version 2.0 — Bank presentation edition
The app opens on a redesigned bank executive overview with category distribution, spending momentum, merchant signals, reward portfolio table, opted-in counts, and a print-friendly executive report. The simulator can be launched using the leading category. Customer Card Matches now supports optional **demo product interest** (not a credit application), with aggregate interest counts in the bank view. Opt-out excludes the profile's spending and its interest even if saved locally. The additional table is automatically created when existing databases open.

See PRESENTATION-GUIDE.md for a five-minute demonstration, business pitch, technical interview questions, limitations and a Power BI exercise.

Upgrade safely: stop the server, extract the new ZIP outside your existing folder, copy the source contents into the folder containing server.js, allow overwrites and do not delete the data directory. Restart with npm start. A fresh installation will seed the sample data normally.
