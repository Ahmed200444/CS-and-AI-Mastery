import matplotlib
matplotlib.use("Agg")                      # draw to a file, no window needed
import matplotlib.pyplot as plt
import pandas as pd
from pathlib import Path  # [setup]
DATA = Path(__file__).resolve().parents[2] / "data" / "cafe_days.csv"  # [setup]
FIG = Path(__file__).resolve().parents[1] / "outputs" / "visitors_vs_sales.png"  # [setup]

df = pd.read_csv(DATA).dropna(subset=["morning_visitors"])
busy = df[df["busy"] == 1]
quiet = df[df["busy"] == 0]

fig, ax = plt.subplots(figsize=(6, 4))
ax.scatter(quiet["morning_visitors"], quiet["sales_eur"], marker="o", label="not busy")
ax.scatter(busy["morning_visitors"], busy["sales_eur"], marker="^", label="busy")
ax.axhline(800, linestyle="--", color="gray")
ax.set_xlabel("morning visitors")
ax.set_ylabel("sales (EUR)")
ax.set_title("Morning visitors vs daily sales")
ax.legend()
fig.tight_layout()
fig.savefig(FIG, dpi=100)

print("points drawn:", len(quiet), "circles +", len(busy), "triangles =", len(df))
print("x label:", ax.get_xlabel(), "| y label:", ax.get_ylabel())
print("figure saved")
