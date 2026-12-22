import pandas as pd
from sklearn.model_selection import train_test_split
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
X = df[FEATURES]          # features: what we know when the cafe opens
y = df["busy"]            # label: what we want to predict

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)
print("train rows:", len(X_train), " test rows:", len(X_test))
print("busy share  train:", round(y_train.mean(), 3), " test:", round(y_test.mean(), 3))

again, _, _, _ = train_test_split(X, y, test_size=0.25, random_state=42)
print("same seed, same split:", list(again.index) == list(X_train.index))

other, _, _, _ = train_test_split(X, y, test_size=0.25, random_state=7)
shared = len(set(other.index) & set(X_train.index))
print("seed 7 vs seed 42: train rows in common:", shared, "of", len(X_train))
print("test rows also in train? (should be 0):", len(set(X_test.index) & set(X_train.index)))
