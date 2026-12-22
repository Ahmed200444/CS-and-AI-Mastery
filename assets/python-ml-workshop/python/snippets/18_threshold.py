import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, precision_score, recall_score
from sklearn.model_selection import cross_val_predict, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
X_train, X_test, y_train, y_test = train_test_split(
    df[FEATURES], df["busy"], test_size=0.25, random_state=42)
model = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), LogisticRegression(max_iter=1000))

# Probabilities for every TRAIN day, each predicted by a model that did not see that day (5-fold).
# We study the cut-off here, so the test set stays closed.
proba = cross_val_predict(model, X_train, y_train, cv=5, method="predict_proba")[:, 1]

print("threshold  flagged  accuracy  precision  recall   (train days, out-of-fold)")
for threshold in [0.2, 0.35, 0.5, 0.65, 0.8]:
    pred = (proba >= threshold).astype(int)      # our own cut-off instead of the default 0.5
    print(f"{threshold:>9}  {pred.sum():>7}  {accuracy_score(y_train, pred):8.3f}  "
          f"{precision_score(y_train, pred, zero_division=0):9.3f}  {recall_score(y_train, pred):6.3f}")
