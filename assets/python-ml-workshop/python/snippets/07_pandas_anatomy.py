import pandas as pd
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
print("shape:", df.shape)
print("columns:", list(df.columns))
print("number columns:", df.select_dtypes("number").shape[1], "| text columns:", df.shape[1] - df.select_dtypes("number").shape[1])
print(df[["temp_c", "morning_visitors", "sales_eur"]].describe().round(1))
print("one column is a Series:", type(df["sales_eur"]).__name__)
print("a list of columns is a DataFrame:", type(df[["sales_eur"]]).__name__)
