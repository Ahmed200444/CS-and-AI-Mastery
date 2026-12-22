import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA).dropna(subset=["morning_visitors"])   # simplest honest choice: drop the 9 gaps
X = df[["morning_visitors"]]
y = df["sales_eur"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)

model = LinearRegression().fit(X_train, y_train)            # learn a line from TRAIN only
print("sales = intercept + slope * visitors")
print("intercept:", round(model.intercept_, 2), " slope:", round(model.coef_[0], 3))

pred = model.predict(X_test)
mae = mean_absolute_error(y_test, pred)
mse = mean_squared_error(y_test, pred)
print("test MAE :", round(mae, 2), "EUR")
print("test MSE :", round(mse, 1))
print("test RMSE:", round(mse ** 0.5, 2), "EUR")
print("test R2  :", round(r2_score(y_test, pred), 3))

# R2 by hand: 1 - (our squared error) / (squared error of always guessing the TRAIN mean)
ss_res = ((y_test - pred) ** 2).sum()
ss_tot = ((y_test - y_train.mean()) ** 2).sum()
print("R2 by hand:", round(1 - ss_res / ss_tot, 3))
print("MAE if we always guess the train mean:", round(mean_absolute_error(y_test, [y_train.mean()] * len(y_test)), 2))
