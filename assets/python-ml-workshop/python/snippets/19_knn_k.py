import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

df = pd.read_csv(DATA)
FEATURES = ["temp_c", "rain_mm", "promo", "event", "is_weekend", "morning_visitors"]
X_train, X_test, y_train, y_test = train_test_split(
    df[FEATURES], df["busy"], test_size=0.25, random_state=42)

print("k   train accuracy   test accuracy")
for k in [1, 3, 5, 9, 15, 25, 51]:
    knn = make_pipeline(SimpleImputer(strategy="median"), StandardScaler(),
                        KNeighborsClassifier(n_neighbors=k))
    knn.fit(X_train, y_train)
    print(f"{k:<3} {knn.score(X_train, y_train):14.3f} {knn.score(X_test, y_test):15.3f}")
