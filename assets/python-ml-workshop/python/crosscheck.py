"""Cross-check the browser (JavaScript) ML library against scikit-learn on the SAME rows.

1. Run `node tests/crosscheck/export_js.mjs` -> writes tests/crosscheck/js_results.json
   (split indices for seed 42 / test fraction 0.25, plus the JS coefficients, metrics and predictions).
2. Run `python python/crosscheck.py` (or tests/crosscheck/crosscheck.py) -> fits scikit-learn on those exact
   indices and compares.

Note: scikit-learn's own train_test_split(random_state=42) shuffles differently, so its index sets differ from
the JS split by design. We therefore never call train_test_split here; we reuse the indices from the JSON.

Tolerances: linear regression intercept/slope/metrics 1e-6 (relative, with a 1e-6 absolute floor);
logistic regression (no penalty) coefficients/probabilities/metrics 1e-4; KNN and logistic predicted classes identical.
"""
import json
import sys
import warnings
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.metrics import (accuracy_score, confusion_matrix, f1_score, mean_absolute_error,
                             mean_squared_error, precision_score, r2_score, recall_score)
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

ROOT = Path(__file__).resolve().parents[1]
JSON_PATH = ROOT / "tests" / "crosscheck" / "js_results.json"
CSV_PATH = ROOT / "data" / "cafe_days.csv"
LIN_TOL = 1e-6
LOG_TOL = 1e-4

failures = []
checks = 0


def check(label, js_value, py_value, tol):
    """Pass when |js - py| <= tol * max(1, |py|)."""
    global checks
    checks += 1
    js_arr, py_arr = np.asarray(js_value, dtype=float), np.asarray(py_value, dtype=float)
    err = float(np.max(np.abs(js_arr - py_arr) / np.maximum(1.0, np.abs(py_arr))))
    ok = err <= tol
    print(f"  {'ok  ' if ok else 'FAIL'} {label:<34} max scaled error {err:.2e} (tol {tol:g})")
    if not ok:
        failures.append(label)


def check_identical(label, js_value, py_value):
    global checks
    checks += 1
    same = list(map(int, js_value)) == list(map(int, py_value))
    print(f"  {'ok  ' if same else 'FAIL'} {label:<34} identical: {same}")
    if not same:
        failures.append(label)


def clf_metrics(y_true, y_pred):
    tn, fp, fn, tp = confusion_matrix(y_true, y_pred, labels=[0, 1]).ravel()
    return {"tp": tp, "fp": fp, "tn": tn, "fn": fn,
            "accuracy": accuracy_score(y_true, y_pred),
            "precision": precision_score(y_true, y_pred, zero_division=0),
            "recall": recall_score(y_true, y_pred, zero_division=0),
            "f1": f1_score(y_true, y_pred, zero_division=0)}


def compare_metrics(prefix, js, py, tol):
    for key in ["tp", "fp", "tn", "fn", "accuracy", "precision", "recall", "f1"]:
        check(f"{prefix} {key}", js[key], py[key], 0 if key in ("tp", "fp", "tn", "fn") else tol)


def linear_section(js, df):
    print("LinearRegression (morning_visitors -> sales_eur)")
    split = js["splits"]["linear"]
    d = df.iloc[split["rows"]]
    assert len(split["rows"]) == split["n"]
    Xtr, ytr = df.iloc[split["train"]][["morning_visitors"]], df.iloc[split["train"]]["sales_eur"]
    Xte, yte = df.iloc[split["test"]][["morning_visitors"]], df.iloc[split["test"]]["sales_eur"]
    assert set(split["train"]).isdisjoint(split["test"]) and d["morning_visitors"].notna().all()
    model = LinearRegression().fit(Xtr, ytr)
    L = js["linear"]
    check("intercept", L["intercept"], model.intercept_, LIN_TOL)
    check("slope", L["coef"], model.coef_, LIN_TOL)
    for part, X, y in [("train", Xtr, ytr), ("test", Xte, yte)]:
        pred = model.predict(X)
        py = {"mae": mean_absolute_error(y, pred), "mse": mean_squared_error(y, pred),
              "rmse": mean_squared_error(y, pred) ** 0.5, "r2": r2_score(y, pred)}
        for k, v in py.items():
            check(f"{part} {k}", L["metrics"][part][k], v, LIN_TOL)
    check("test predictions", L["predictions_test"], model.predict(Xte), LIN_TOL)


def classifier_section(js, df):
    split = js["splits"]["all"]
    cols = js["logistic"]["features"]
    Xtr, ytr = df.iloc[split["train"]][cols], df.iloc[split["train"]]["busy"].to_numpy()
    Xte, yte = df.iloc[split["test"]][cols], df.iloc[split["test"]]["busy"].to_numpy()
    assert set(split["train"]).isdisjoint(split["test"]) and len(split["train"]) + len(split["test"]) == 300

    imputer = SimpleImputer(strategy="median").fit(Xtr)
    scaler = StandardScaler().fit(imputer.transform(Xtr))
    print("Preprocessing fitted on the JS train rows")
    check("imputer medians", js["logistic"]["impute_medians"], imputer.statistics_, 1e-9)
    check("scaler mean", js["logistic"]["scaler"]["mean"], scaler.mean_, 1e-9)
    check("scaler std (ddof=0)", js["logistic"]["scaler"]["std"], scaler.scale_, 1e-9)

    print("LogisticRegression(penalty=None), 6 scaled features")
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        try:
            lr = LogisticRegression(penalty=None, solver="lbfgs", max_iter=10000, tol=1e-12)
        except Exception:  # newer releases may phrase "no penalty" differently
            lr = LogisticRegression(C=np.inf, solver="lbfgs", max_iter=10000, tol=1e-12)
        pipe = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), lr).fit(Xtr, ytr)
    J = js["logistic"]
    check("intercept", J["intercept"], lr.intercept_[0], LOG_TOL)
    check("coefficients", J["coef"], lr.coef_[0], LOG_TOL)
    check("test probabilities", J["proba_test"], pipe.predict_proba(Xte)[:, 1], LOG_TOL)
    check_identical("test predicted classes", J["pred_test"], pipe.predict(Xte))
    compare_metrics("train", J["metrics"]["train"], clf_metrics(ytr, pipe.predict(Xtr)), LOG_TOL)
    compare_metrics("test", J["metrics"]["test"], clf_metrics(yte, pipe.predict(Xte)), LOG_TOL)

    print("KNeighborsClassifier(5), 6 scaled features")
    knn = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(),
                        KNeighborsClassifier(n_neighbors=5)).fit(Xtr, ytr)
    K = js["knn"]
    check_identical("test predicted classes", K["pred_test"], knn.predict(Xte))
    check("test vote shares", K["proba_test"], knn.predict_proba(Xte)[:, 1], 1e-9)
    compare_metrics("test", K["metrics"]["test"], clf_metrics(yte, knn.predict(Xte)), LOG_TOL)


def main():
    if not JSON_PATH.exists():
        print(f"ERROR: {JSON_PATH} not found.\nRun first:  node tests/crosscheck/export_js.mjs", file=sys.stderr)
        return 2
    js = json.loads(JSON_PATH.read_text(encoding="utf-8"))
    if js.get("schema_version") != 1:
        print(f"ERROR: unexpected schema_version {js.get('schema_version')!r}", file=sys.stderr)
        return 2
    df = pd.read_csv(CSV_PATH)
    linear_section(js, df)
    classifier_section(js, df)
    print(f"\n{checks - len(failures)} of {checks} checks passed")
    if failures:
        print("FAILED:", ", ".join(failures), file=sys.stderr)
        return 1
    print("CROSSCHECK PASSED")
    return 0


if __name__ == "__main__":
    sys.exit(main())
