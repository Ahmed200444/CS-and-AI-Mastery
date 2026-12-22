import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA).dropna(subset=["morning_visitors"])
for cols in (["morning_visitors"], ["morning_visitors", "promo"], ["morning_visitors", "promo", "is_weekend"]):
    X_train, X_test, y_train, y_test = train_test_split(df[cols], df["sales_eur"], test_size=0.25, random_state=42)
    model = LinearRegression().fit(X_train, y_train)
    pred = model.predict(X_test)
    print(f"{' + '.join(cols):<42} test MAE {mean_absolute_error(y_test, pred):6.2f}   test R2 {r2_score(y_test, pred):.3f}")
