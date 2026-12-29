"""Add every missing day, up to yesterday, to the file the model learns from.

Run from the repo root:  uv run python -m volcast.update_swings
"""

import pandas as pd

from volcast.features import realized_vol
from volcast.forecast import DAY, SWINGS_FILE, prices_before, swings
from volcast.swings import COINS

if __name__ == "__main__":
    today = pd.Timestamp.now("UTC").floor("D")

    # Stop at yesterday: today isn't over, so its swing would be too small.
    missing = pd.date_range(swings.index[-1] + DAY, today - DAY)
    table = swings.copy()

    for day in missing:
        for coin in COINS:
            # day + DAY is the moment this day ends, so the whole day is included.
            prices = prices_before(coin + "USDT", day + DAY)
            rv = realized_vol(prices)      # about 31 days of swings
            table.loc[day, coin] = rv.loc[day]  # keep only this day's swing
        print("added", day.date())

    table.to_csv(SWINGS_FILE, index_label="day",
                 date_format="%Y-%m-%d", float_format="%.6f")
