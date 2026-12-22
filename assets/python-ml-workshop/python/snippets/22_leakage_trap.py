import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
HONEST = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
TRAP = HONEST + ["closing_receipts"]           # only known AFTER the cafe closes

for name, cols in [("honest features (known at opening)", HONEST),
                   ("TRAP: + closing_receipts", TRAP)]:
    X_train, X_test, y_train, y_test = train_test_split(
        df[cols], df["busy"], test_size=0.25, random_state=42)
    model = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(),
                          LogisticRegression(max_iter=1000)).fit(X_train, y_train)
    print(f"{name:<36} test accuracy: {model.score(X_test, y_test):.3f}")

print("correlation of closing_receipts with sales_eur:",
      round(df["closing_receipts"].corr(df["sales_eur"]), 3))
