"""Practice classifier: will tomorrow be a busy day?  (the final mini-project of the workshop)

Rules of the project
  * Features must be known when the cafe OPENS: temp_c, rain_mm, promo, event, is_weekend, morning_visitors.
  * Every learned step (median imputer, scaler, model) lives inside ONE Pipeline, fitted on train only.
  * The test set is opened once for the final numbers. Choices (k) are made with cross-validation on train.
  * Section 6 shows a TRAP on purpose: adding closing_receipts. Never ship that.

Run:  python python/mini_project.py      (output is saved by python/run_all.py)
"""
from pathlib import Path

import pandas as pd
from sklearn.dummy import DummyClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, f1_score, precision_score, recall_score
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

DATA = Path(__file__).resolve().parents[1] / "data" / "cafe_days.csv"
SEED = 42
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
TRAP_FEATURE = "closing_receipts"


def make_pipeline(model):
    """Imputer, scaler and model in one object, so fit() only ever sees training rows."""
    return Pipeline([("impute", SimpleImputer(strategy="median")),
                     ("scale", StandardScaler()),
                     ("model", model)])


def report(name, y_true, y_pred):
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred).ravel()
    print(f"{name}")
    print(f"  confusion matrix (rows = actual, columns = predicted)")
    print(f"                    predicted not busy   predicted busy")
    print(f"  actual not busy   {tn:>18}   {fp:>14}   (TN, FP)")
    print(f"  actual busy       {fn:>18}   {tp:>14}   (FN, TP)")
    print(f"  accuracy : {accuracy_score(y_true, y_pred):.3f}")
    print(f"  precision: {precision_score(y_true, y_pred, zero_division=0):.3f}   (of the days we called busy, how many were)")
    print(f"  recall   : {recall_score(y_true, y_pred):.3f}   (of the busy days, how many we caught)")
    print(f"  F1       : {f1_score(y_true, y_pred):.3f}")


def main():
    df = pd.read_csv(DATA)
    print("1. DATA")
    print(f"  rows: {len(df)}   busy days: {int(df['busy'].sum())} ({df['busy'].mean():.1%})")
    print(f"  missing values  temp_c: {int(df['temp_c'].isna().sum())}  morning_visitors: {int(df['morning_visitors'].isna().sum())}")
    print(f"  features: {FEATURES}")

    X_train, X_test, y_train, y_test = train_test_split(
        df[FEATURES], df["busy"], test_size=0.25, random_state=SEED, stratify=df["busy"])
    print(f"\n2. SPLIT (random_state={SEED}, stratified)  train: {len(X_train)} rows   test: {len(X_test)} rows")
    print(f"  busy share  train: {y_train.mean():.3f}   test: {y_test.mean():.3f}")

    print("\n3. BASELINE (always predict the most common class)")
    baseline = DummyClassifier(strategy="most_frequent").fit(X_train, y_train)
    report("baseline", y_test, baseline.predict(X_test))

    print("\n4. CHOOSING k FOR KNN with 5-fold cross-validation on TRAIN only")
    scores = {}
    for k in [1, 3, 5, 9, 15, 25]:
        scores[k] = cross_val_score(make_pipeline(KNeighborsClassifier(n_neighbors=k)), X_train, y_train, cv=5).mean()
        print(f"  k={k:<3} mean CV accuracy: {scores[k]:.3f}")
    best_k = max(scores, key=scores.get)
    print(f"  chosen k: {best_k}")

    print("\n5. FINAL COMPARISON on the test set (opened once)")
    candidates = {
        "logistic regression": make_pipeline(LogisticRegression(max_iter=1000)),
        f"KNN (k={best_k})": make_pipeline(KNeighborsClassifier(n_neighbors=best_k)),
    }
    for name, pipe in candidates.items():
        pipe.fit(X_train, y_train)
        report(name, y_test, pipe.predict(X_test))

    print("\n6. TRAP (do not copy): adding closing_receipts, which is only known AFTER closing")
    trap_cols = FEATURES + [TRAP_FEATURE]
    Xt_train, Xt_test, yt_train, yt_test = train_test_split(
        df[trap_cols], df["busy"], test_size=0.25, random_state=SEED, stratify=df["busy"])
    honest = candidates["logistic regression"].score(X_test, y_test)
    trap = make_pipeline(LogisticRegression(max_iter=1000)).fit(Xt_train, yt_train).score(Xt_test, yt_test)
    print(f"  logistic accuracy without the trap column: {honest:.3f}")
    print(f"  logistic accuracy WITH closing_receipts  : {trap:.3f}   <- looks better, but it cannot be used at opening time")
    print("  The honest score is the first one. A feature you cannot know when you predict is leakage.")


if __name__ == "__main__":
    main()
