import pandas as pd
from sklearn.model_selection import train_test_split
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
for name, kwargs in [("plain", {}), ("stratified", {"stratify": df["busy"]})]:
    X_train, X_test, y_train, y_test = train_test_split(
        df[FEATURES], df["busy"], test_size=0.25, random_state=42, **kwargs)
    print(f"{name:<11} busy share  train: {y_train.mean():.3f}  test: {y_test.mean():.3f}  (all: {df['busy'].mean():.3f})")
