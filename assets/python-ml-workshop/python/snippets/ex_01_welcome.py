import pandas as pd
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
promo_days = int(df["promo"].sum())
print("promo days:", promo_days, "of", len(df))
print("share of promo days:", round(promo_days / len(df), 3))
print("busy share on promo days:", round(df.loc[df["promo"] == 1, "busy"].mean(), 3))
print("busy share on other days:", round(df.loc[df["promo"] == 0, "busy"].mean(), 3))
