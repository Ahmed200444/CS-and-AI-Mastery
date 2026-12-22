import pandas as pd
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
print("rows, columns:", df.shape)
print(df[["weekday", "morning_visitors", "sales_eur", "busy"]].head(3))
print("share of busy days:", round(df["busy"].mean(), 3))
