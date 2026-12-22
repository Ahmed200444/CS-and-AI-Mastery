import numpy as np
import pandas as pd
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]

sales = pd.read_csv(DATA)["sales_eur"].to_numpy()      # a NumPy array of 300 floats

# loop: one value at a time
hundreds_loop = []
for s in sales:
    hundreds_loop.append(s / 100)

# vectorized: one expression for the whole array
hundreds = sales / 100

print("same answer:", np.allclose(hundreds_loop, hundreds))
print("first five, in hundreds of EUR:", np.round(hundreds[:5], 2))
is_busy = sales >= 800                                  # a boolean array
print("busy days:", is_busy.sum(), "of", is_busy.size)
print("mean, std:", round(sales.mean(), 2), round(sales.std(), 2))
