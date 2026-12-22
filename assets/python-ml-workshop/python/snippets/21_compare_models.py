import pandas as pd
from sklearn.dummy import DummyClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
X_train, X_test, y_train, y_test = train_test_split(
    df[FEATURES], df["busy"], test_size=0.25, random_state=42)

def prep():
    return [SimpleImputer(strategy="median"), StandardScaler()]

models = {
    "baseline (most frequent)": DummyClassifier(strategy="most_frequent"),
    "logistic regression": make_pipeline(*prep(), LogisticRegression(max_iter=1000)),
    "KNN, k=5": make_pipeline(*prep(), KNeighborsClassifier(n_neighbors=5)),
}

print("model                      5-fold CV (train only)   test acc  test F1")
for name, model in models.items():
    cv = cross_val_score(model, X_train, y_train, cv=5).mean()      # no test rows touched
    model.fit(X_train, y_train)
    pred = model.predict(X_test)
    print(f"{name:<26} {cv:>14.3f} {accuracy_score(y_test, pred):14.3f} {f1_score(y_test, pred):8.3f}")

# Choose k with cross-validation on TRAIN, and open the test set exactly once at the end.
best_k = max([1, 3, 5, 9, 15, 25],
             key=lambda k: cross_val_score(make_pipeline(*prep(), KNeighborsClassifier(n_neighbors=k)),
                                           X_train, y_train, cv=5).mean())
final = make_pipeline(*prep(), KNeighborsClassifier(n_neighbors=best_k)).fit(X_train, y_train)
print("k chosen by cross-validation:", best_k, "-> one look at the test set:",
      round(final.score(X_test, y_test), 3))
