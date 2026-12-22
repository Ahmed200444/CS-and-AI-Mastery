import csv
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]


def is_busy(sales_eur, threshold=800):
    """A function packages a rule so you can reuse it."""
    return sales_eur >= threshold


def summarize(values):
    return min(values), max(values), sum(values) / len(values)


all_sales = []
busy_days = 0
with open(DATA, newline="") as f:
    for row in csv.DictReader(f):          # one dict per CSV row
        value = float(row["sales_eur"])    # CSV text must become a number
        all_sales.append(value)
        if is_busy(value):
            busy_days += 1

low, high, mean = summarize(all_sales)
print("days read:", len(all_sales))
print("busy days:", busy_days)
print("lowest, highest, mean sales:", low, high, round(mean, 2))
print("busy days if the bar were 1000:", sum(1 for v in all_sales if is_busy(v, threshold=1000)))
