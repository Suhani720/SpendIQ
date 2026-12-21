PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS customers (
 id INTEGER PRIMARY KEY, alias TEXT NOT NULL, consent INTEGER NOT NULL CHECK(consent IN (0,1)), segment_seed TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS transactions (
 id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES customers(id),
 date TEXT NOT NULL, merchant TEXT NOT NULL,
 category TEXT NOT NULL CHECK(category IN ('Groceries','Dining','Shopping','Transport','Travel','Entertainment','Bills')),
 cents INTEGER NOT NULL CHECK(cents > 0)
);
CREATE INDEX IF NOT EXISTS transactions_customer_date ON transactions(customer_id,date);
CREATE TABLE IF NOT EXISTS cards (
 id INTEGER PRIMARY KEY, name TEXT NOT NULL, annual_fee_cents INTEGER NOT NULL, base_rate REAL NOT NULL,
 rates TEXT NOT NULL, color TEXT NOT NULL, description TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS product_interest (
 customer_id INTEGER NOT NULL REFERENCES customers(id),
 card_id INTEGER NOT NULL REFERENCES cards(id),
 PRIMARY KEY(customer_id,card_id)
);
