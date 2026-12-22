import pandas as pd
from sklearn.dummy import DummyClassifier
from sklearn.metrics import accuracy_score, recall_score, precision_score
from sklearn.model_selection import train_test_split
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]

# A rare label for this demo: only the very best days (sales of 1100 EUR or more).
df["very_busy"] = (df["sales_eur"] >= 1100).astype(int)
print("very busy days:", df["very_busy"].sum(), "of", len(df), "=", round(df["very_busy"].mean(), 3))

X_train, X_test, y_train, y_test = train_test_split(
    df[FEATURES], df["very_busy"], test_size=0.25, random_state=42, stratify=df["very_busy"])

always_no = DummyClassifier(strategy="most_frequent").fit(X_train, y_train)
pred = always_no.predict(X_test)
print("accuracy of 'always say not very busy':", round(accuracy_score(y_test, pred), 3))
print("recall (very busy days found):", recall_score(y_test, pred))
print("precision:", precision_score(y_test, pred, zero_division=0), "(no positive predictions at all)")

# For the real 'busy' label (45% of days) the same trick scores much lower:
print("baseline accuracy for 'busy' (always no):", round(1 - df["busy"].mean(), 3))
