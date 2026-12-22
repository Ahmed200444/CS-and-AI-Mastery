import numpy as np
import pandas as pd
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

sales = pd.read_csv(DATA)["sales_eur"].to_numpy()
z = (sales - sales.mean()) / sales.std()      # one expression, no loop
print("mean of z:", round(float(z.mean()), 6), " std of z:", round(float(z.std()), 6))
print("days more than 2 std from the mean:", int((np.abs(z) > 2).sum()))
print("highest z-score:", round(float(z.max()), 2), "on day", int(z.argmax()))
