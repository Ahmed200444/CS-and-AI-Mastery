import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LinearRegression
from sklearn.metrics import r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA).dropna(subset=["morning_visitors"])
X_train, X_test, y_train, y_test = train_test_split(
    df[["morning_visitors", "promo"]], df["sales_eur"], test_size=0.25, random_state=42)

simple = LinearRegression().fit(X_train[["morning_visitors"]], y_train)
pred = simple.predict(X_test[["morning_visitors"]])
residual = y_test - pred                       # residual = actual - predicted
table = pd.DataFrame({"visitors": X_test["morning_visitors"], "actual": y_test,
                      "predicted": pred.round(1), "residual": residual.round(1)})
print(table.head(5))
print("mean residual on train (always ~0 for a line with an intercept):",
      round((y_train - simple.predict(X_train[["morning_visitors"]])).mean(), 6))

print("mean residual on test, by promo day (a pattern the line missed):")
print(residual.groupby(X_test["promo"]).mean().round(1))

with_promo = make_pipeline(SimpleImputer(strategy="median"), LinearRegression()).fit(X_train, y_train)
print("test R2, visitors only      :", round(r2_score(y_test, pred), 3))
print("test R2, visitors + promo   :", round(r2_score(y_test, with_promo.predict(X_test)), 3))
