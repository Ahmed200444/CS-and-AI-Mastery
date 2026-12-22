import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]
FIG = Path(__file__).resolve().parents[1] / "outputs" / "sales_histogram.png"  # [setup]

sales = pd.read_csv(DATA)["sales_eur"]
fig, ax = plt.subplots(figsize=(6, 4))
counts, edges, _ = ax.hist(sales, bins=10, color="lightsteelblue", edgecolor="black")
ax.axvline(800, linestyle="--", color="black", label="busy threshold (800)")
ax.set_xlabel("sales (EUR)")
ax.set_ylabel("number of days")
ax.set_title("How many days sold how much?")
ax.legend()
fig.tight_layout()
fig.savefig(FIG, dpi=100)
print("days per bin:", counts.astype(int).tolist())
print("bin edges start at", round(float(edges[0]), 1), "and end at", round(float(edges[-1]), 1))
print("days at or above 800:", int((sales >= 800).sum()))
