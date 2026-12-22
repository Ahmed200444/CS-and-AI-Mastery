import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
df = pd.read_csv(DATA).dropna(subset=FEATURES)     # drop the 27 incomplete days: this demo is only about the scaler
X = df[FEATURES]
y = df["busy"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)

# 1) Does scaling matter for distance-based models?
raw = KNeighborsClassifier(n_neighbors=5).fit(X_train, y_train)
scaled = make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=5)).fit(X_train, y_train)
print("k=5 test accuracy, no scaling  :", round(raw.score(X_test, y_test), 3))
print("k=5 test accuracy, with scaling:", round(scaled.score(X_test, y_test), 3))

# 2) WRONG: fit the scaler on all 300 days, test days included.
wrong_scaler = StandardScaler().fit(X)
# RIGHT: fit the scaler on the training days only, then reuse it on the test days.
right_scaler = StandardScaler().fit(X_train)
print("mean of morning_visitors the scaler used   wrong:", round(wrong_scaler.mean_[5], 2),
      " right:", round(right_scaler.mean_[5], 2))

for name, scaler in [("wrong (all data)", wrong_scaler), ("right (train only)", right_scaler)]:
    knn = KNeighborsClassifier(n_neighbors=5).fit(scaler.transform(X_train), y_train)
    print(f"test accuracy with scaler fitted on {name}: {knn.score(scaler.transform(X_test), y_test):.3f}")
