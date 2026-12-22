import pandas as pd
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
order = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
by_day = df.groupby("weekday")["sales_eur"].mean().reindex(order)
print(by_day.round(1))

print(df.groupby("promo").agg(days=("day_id", "count"),
                              mean_sales=("sales_eur", "mean"),
                              busy_rate=("busy", "mean")).round(2))

weekdays_only = df[df["is_weekend"] == 0]
print("promo effect on weekdays only:")
print(weekdays_only.groupby("promo")["sales_eur"].mean().round(1))
print(df[["promo", "morning_visitors", "closing_receipts"]].corrwith(df["sales_eur"]).round(2))
