-- Spending by category (opted-in synthetic customers).
SELECT t.category, COUNT(*) AS transaction_count,
       ROUND(SUM(t.cents) / 100.0, 2) AS total_cad
FROM transactions t
JOIN customers c ON c.id=t.customer_id AND c.consent=1
WHERE t.date BETWEEN '2026-07-01' AND '2026-12-31'
GROUP BY t.category ORDER BY total_cad DESC;

-- Month-over-month spending.
SELECT substr(t.date,1,7) AS month, ROUND(SUM(t.cents)/100.0,2) AS spending_cad
FROM transactions t JOIN customers c ON c.id=t.customer_id
WHERE c.consent=1 AND t.date BETWEEN '2026-07-01' AND '2026-12-31'
GROUP BY month ORDER BY month;

-- Merchant totals.
SELECT t.merchant, t.category, ROUND(SUM(t.cents)/100.0,2) AS spending_cad
FROM transactions t JOIN customers c ON c.id=t.customer_id
WHERE c.consent=1 AND t.date BETWEEN '2026-07-01' AND '2026-12-31'
GROUP BY t.merchant,t.category ORDER BY spending_cad DESC;
