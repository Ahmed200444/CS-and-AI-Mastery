import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA).dropna(subset=["morning_visitors"])
small = df.sample(n=20, random_state=1)                 # only 10 days to learn from: overfitting is easy to see
X = small[["morning_visitors"]]
y = small["sales_eur"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.5, random_state=0)

print("degree  train R2  test R2")
for degree in [0, 1, 3, 5, 7]:
    if degree == 0:
        pred_train = np.full(len(y_train), y_train.mean())      # underfit: ignore the feature
        pred_test = np.full(len(y_test), y_train.mean())
    else:
        model = make_pipeline(StandardScaler(), PolynomialFeatures(degree), LinearRegression())
        model.fit(X_train, y_train)
        pred_train, pred_test = model.predict(X_train), model.predict(X_test)
    print(f"{degree:>6}  {r2_score(y_train, pred_train):8.3f}  {r2_score(y_test, pred_test):7.3f}")
