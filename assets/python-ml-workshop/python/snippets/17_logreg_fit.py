import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
X_train, X_test, y_train, y_test = train_test_split(
    df[FEATURES], df["busy"], test_size=0.25, random_state=42)

model = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), LogisticRegression(max_iter=1000))
model.fit(X_train, y_train)                      # imputer, scaler and model all learn from TRAIN only
pred = model.predict(X_test)
tn, fp, fn, tp = confusion_matrix(y_test, pred).ravel()
print("confusion matrix  TN:", tn, " FP:", fp, " FN:", fn, " TP:", tp)
print("accuracy :", round(accuracy_score(y_test, pred), 3))
print("precision:", round(precision_score(y_test, pred), 3), "= TP / (TP + FP) =", tp, "/", tp + fp)
print("recall   :", round(recall_score(y_test, pred), 3), "= TP / (TP + FN) =", tp, "/", tp + fn)
print("F1       :", round(f1_score(y_test, pred), 3))

# The model outputs a probability first; the 0.5 cut-off turns it into a class.
proba = model.predict_proba(X_test)[:, 1]
print("first three probabilities:", proba[:3].round(3))
z = model[-1].decision_function(model[:-1].transform(X_test))[:3]   # the straight-line score
print("sigmoid of the score     :", (1 / (1 + np.exp(-z))).round(3))
print("scaled coefficients:", dict(zip(FEATURES, model[-1].coef_[0].round(2).tolist())))
