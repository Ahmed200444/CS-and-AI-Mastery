import pandas as pd
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
weekend = df["is_weekend"] == 1                  # a mask: one True/False per row
print(weekend.head(7).tolist())
print("weekend days:", weekend.sum())

print("mean sales, weekend:", round(df.loc[weekend, "sales_eur"].mean(), 1))
print("mean sales, weekday:", round(df.loc[~weekend, "sales_eur"].mean(), 1))

promo_on_weekday = (df["promo"] == 1) & (df["is_weekend"] == 0)   # & needs the brackets
print("promo days that are not weekends:", promo_on_weekday.sum())
print(df.loc[promo_on_weekday, ["day_id", "weekday", "sales_eur"]].head(3))
print("very rainy days (rain_mm > 10):", (df["rain_mm"] > 10).sum())
