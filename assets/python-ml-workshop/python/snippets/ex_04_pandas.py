import pandas as pd
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
df["rainy"] = df["rain_mm"] > 5                  # a new True/False column from a comparison
print(df.groupby("rainy").agg(days=("day_id", "count"),
                              mean_sales=("sales_eur", "mean"),
                              mean_visitors=("morning_visitors", "mean")).round(1))
weekdays = df[df["is_weekend"] == 0]
print("weekdays only:")
print(weekdays.groupby("rainy")["sales_eur"].mean().round(1))
