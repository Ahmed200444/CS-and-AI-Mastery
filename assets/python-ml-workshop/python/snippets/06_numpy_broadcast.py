import numpy as np
import pandas as pd
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

table = np.array([[1, 2, 3],
                  [4, 5, 6]])            # shape (2, 3)
row = np.array([10, 20, 30])             # shape (3,)  -> stretched down the rows
col = np.array([[100], [200]])           # shape (2, 1) -> stretched across the columns
print(table + row)
print(table + col)

df = pd.read_csv(DATA)
X = df[["morning_visitors", "sales_eur"]].dropna().to_numpy()[:4]   # four complete rows
mean = X.mean(axis=0)                    # shape (2,): one mean per column
std = X.std(axis=0)                      # population std (ddof=0), same as StandardScaler
Z = (X - mean) / std                     # (4, 2) - (2,) -> broadcasting
print("X shape:", X.shape, " mean shape:", mean.shape)
print(np.round(Z, 2))
print("column means ~0:", np.allclose(Z.mean(axis=0), 0), "| column stds = 1:", np.allclose(Z.std(axis=0), 1))
