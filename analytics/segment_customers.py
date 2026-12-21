"""Optional exploratory k-means on synthetic category spending shares.
Run after starting SpendIQ once. No third-party packages required.
"""
import csv
import math
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATEGORIES = ["Groceries", "Dining", "Shopping", "Transport", "Travel", "Entertainment", "Bills"]

def cluster(vectors, k=3, iterations=100):
    if len(vectors) < k:
        raise ValueError("Not enough consenting profiles")
    distance = lambda a,b: sum((x-y)**2 for x,y in zip(a,b))
    centroids = [vectors[0][:]]
    for _ in range(1,k):
        centroids.append(max(vectors,key=lambda v:min(distance(v,c) for c in centroids))[:])
    labels = []
    for _ in range(iterations):
        new = [min(range(k),key=lambda i:distance(v,centroids[i])) for v in vectors]
        if new == labels:
            break
        labels = new
        for i in range(k):
            group = [v for v,label in zip(vectors,labels) if label==i]
            if group:
                centroids[i] = [sum(col)/len(group) for col in zip(*group)]
    return labels,centroids

def main():
    db = sqlite3.connect(ROOT / "data" / "spendiq.sqlite")
    rows = db.execute("""SELECT t.customer_id,t.category,SUM(t.cents)
      FROM transactions t JOIN customers c ON t.customer_id=c.id
      WHERE c.consent=1 AND date BETWEEN '2026-07-01' AND '2026-12-31'
      GROUP BY t.customer_id,t.category ORDER BY t.customer_id""").fetchall()
    profiles = {}
    for customer,category,cents in rows:
        profiles.setdefault(customer,{})[category] = cents
    vectors = [[p.get(cat,0)/sum(p.values()) for cat in CATEGORIES] for p in profiles.values()]
    labels,centroids = cluster(vectors)
    path = ROOT / "data" / "segment_summary.csv"
    with path.open("w",newline="") as file:
        writer = csv.writer(file)
        writer.writerow(["cluster","profiles","dominant_category",*CATEGORIES])
        for i,c in enumerate(centroids):
            count = labels.count(i)
            if count >= 2:
                writer.writerow([i+1,count,CATEGORIES[max(range(len(c)),key=c.__getitem__)],*[round(v,4) for v in c]])
    print("Exported exploratory aggregate cluster summary:", path)
if __name__ == "__main__":
    main()
