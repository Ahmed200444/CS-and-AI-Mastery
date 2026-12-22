import pandas as pd
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
gaps = df.isna().sum()
print(gaps[gaps > 0])
print("days with at least one gap:", df.isna().any(axis=1).sum())

v = df["morning_visitors"]
print("mean skips the gaps:", round(v.mean(), 2), "from", v.count(), "values")
median = v.median()
filled = v.fillna(median)
print("median used to fill:", median, "-> values now:", filled.count())
print("mean after filling:", round(filled.mean(), 2))
print("rows left if we drop every gap:", len(df.dropna()))
