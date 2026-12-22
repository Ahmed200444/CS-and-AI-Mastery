import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_score, recall_score
from sklearn.model_selection import cross_val_predict, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
X_train, X_test, y_train, y_test = train_test_split(df[FEATURES], df["busy"], test_size=0.25, random_state=42)
model = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), LogisticRegression(max_iter=1000))

# Choose the threshold from out-of-fold probabilities on TRAIN only.
oof = cross_val_predict(model, X_train, y_train, cv=5, method="predict_proba")[:, 1]
best = None
for threshold in np.arange(0.05, 0.96, 0.05):
    if recall_score(y_train, oof >= threshold) >= 0.9:
        best = round(float(threshold), 2)          # keep the highest threshold that still gets recall >= 0.9
print("threshold chosen on train:", best)

model.fit(X_train, y_train)
pred = model.predict_proba(X_test)[:, 1] >= best   # the test set is opened once, here
print("test recall   :", round(recall_score(y_test, pred), 3))
print("test precision:", round(precision_score(y_test, pred), 3))
