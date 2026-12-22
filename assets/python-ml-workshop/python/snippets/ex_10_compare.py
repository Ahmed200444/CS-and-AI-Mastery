import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, precision_score, recall_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
y = (df["sales_eur"] >= 1100).astype(int)          # the rare label: only the very best days
X_train, X_test, y_train, y_test = train_test_split(
    df[FEATURES], y, test_size=0.25, random_state=42, stratify=y)

for name, weight in [("plain", None), ("class_weight=balanced", "balanced")]:
    model = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(),
                          LogisticRegression(max_iter=1000, class_weight=weight)).fit(X_train, y_train)
    pred = model.predict(X_test)
    print(f"{name:<22} accuracy {accuracy_score(y_test, pred):.3f}  "
          f"precision {precision_score(y_test, pred, zero_division=0):.3f}  recall {recall_score(y_test, pred):.3f}")
print("always-no baseline accuracy:", round(1 - y_test.mean(), 3))
