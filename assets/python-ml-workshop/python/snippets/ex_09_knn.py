import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.model_selection import GridSearchCV, train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
X_train, X_test, y_train, y_test = train_test_split(df[FEATURES], df["busy"], test_size=0.25, random_state=42)

pipe = Pipeline([("impute", SimpleImputer(strategy="median")),
                 ("scale", StandardScaler()),
                 ("knn", KNeighborsClassifier())])
search = GridSearchCV(pipe, {"knn__n_neighbors": list(range(1, 26, 2))}, cv=5)
search.fit(X_train, y_train)                       # every scaler fit happens inside a training fold
print("best k (5-fold CV on train):", search.best_params_["knn__n_neighbors"])
print("cross-validated accuracy   :", round(search.best_score_, 3))
print("test accuracy, opened once :", round(search.score(X_test, y_test), 3))
