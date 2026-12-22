"""Generate the synthetic 'cafe_days' dataset used throughout the companion.

Everything here is invented: 300 fictional days of a fictional cafe.
Run:  python python/make_data.py   (writes data/cafe_days.csv)
Requires numpy only. Seed is fixed, so the file is reproducible with the same numpy version.
"""
import csv
import math
from pathlib import Path

import numpy as np

SEED = 2024
N_DAYS = 300
DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
BUSY_THRESHOLD_EUR = 800  # "busy" means sales_eur >= this


def main() -> None:
    rng = np.random.default_rng(SEED)
    rows = []
    for day_id in range(N_DAYS):
        weekday = day_id % 7
        is_weekend = int(weekday >= 5)
        temp = 15 + 9 * math.sin(2 * math.pi * day_id / 365 - 1.2) + rng.normal(0, 2.5)
        rain = float(rng.exponential(6.0)) if rng.random() < 0.3 else 0.0
        promo = int(rng.random() < 0.2)
        event = int(rng.random() < 0.1)
        visitors = (
            120 + 55 * is_weekend + 35 * event + 18 * promo
            - 2.2 * rain + 1.5 * (temp - 15) + rng.normal(0, 18)
        )
        visitors = int(round(max(20.0, visitors)))
        sales = 120 + 4.8 * visitors + 70 * promo + 2.0 * max(0.0, 15 - temp) + rng.normal(0, 70)
        sales = round(float(sales), 2)
        receipts = int(round(sales / max(3.0, rng.normal(7.5, 0.3))))
        rows.append({
            "day_id": day_id,
            "weekday": DAY_NAMES[weekday],
            "is_weekend": is_weekend,
            "temp_c": round(float(temp), 1),
            "rain_mm": round(rain, 1),
            "promo": promo,
            "event": event,
            "morning_visitors": visitors,
            "sales_eur": sales,
            "busy": int(sales >= BUSY_THRESHOLD_EUR),
            "closing_receipts": receipts,
        })

    # Missing values (deterministic, completely at random): ~7% temp_c, ~3% morning_visitors
    miss_rng = np.random.default_rng(SEED + 1)
    for r in rows:
        if miss_rng.random() < 0.07:
            r["temp_c"] = ""
        if miss_rng.random() < 0.03:
            r["morning_visitors"] = ""

    out = Path(__file__).resolve().parent.parent / "data" / "cafe_days.csv"
    with out.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()), lineterminator="\n")
        w.writeheader()
        w.writerows(rows)

    busy_rate = sum(r["busy"] for r in rows) / len(rows)
    print(f"wrote {out} rows={len(rows)} busy_rate={busy_rate:.3f} "
          f"missing_temp={sum(r['temp_c'] == '' for r in rows)} "
          f"missing_visitors={sum(r['morning_visitors'] == '' for r in rows)}")


if __name__ == "__main__":
    main()
