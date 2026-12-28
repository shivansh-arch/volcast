"""Save the 135-day test for the app's "Track record" page.

Run from the repo root:  uv run python -m volcast.track_record
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd

from volcast.baseline import rmse
from volcast.features import log_returns, realized_vol
from volcast.har import har_features
from volcast.train import COINS
from volcast.walk_forward import walk_forward

OUTPUT = Path("web/public/track-record.json")

# Short name in the file -> column in our table.
METHODS = {"har": "har", "naive": "daily", "week": "weekly"}

# The wild days of August 2026. The page also shows the scores without them.
AUGUST_JUMP = pd.date_range("2026-08-19", "2026-08-22", tz="UTC")


def price_paths(prices: pd.DataFrame) -> dict[pd.Timestamp, list[float]]:
    """For each day: how far the price had moved since midnight, every 15 minutes, in %."""
    r = log_returns(prices)
    since_midnight = r.groupby(r.index.normalize()).cumsum()
    moved = (np.exp(since_midnight) - 1) * 100
    moved = moved.resample("15min").last()
    return {day: path.tolist() for day, path in moved.groupby(moved.index.normalize())}


def scores(table: pd.DataFrame) -> dict[str, float]:
    """RMSE of each method, in percentage points."""
    return {
        name: float(round(rmse(table["rv"], table[column]) * 100, 3))
        for name, column in METHODS.items()
    }


def track_record(symbol: str) -> dict:
    prices = pd.read_parquet(f"data/processed/{symbol}.parquet")
    paths = price_paths(prices)
    table = har_features(realized_vol(prices))
    table["har"] = walk_forward(table)
    table = table.dropna()  # keeps the 135 test days

    days = []
    for date, row in table.iterrows():
        path = paths[date]
        days.append({
            "date": date.strftime("%Y-%m-%d"),
            **{name: round(row[column] * 100, 2) for name, column in METHODS.items()},
            "real": round(row["rv"] * 100, 2),
            "inside": bool(abs(path[-1]) <= row["har"] * 100),  # did it end inside the range?
            "path": [round(moved, 2) for moved in path],
        })
    return {
        "scores": scores(table),
        "scores_without_jump": scores(table.drop(AUGUST_JUMP)),
        "days": days,
    }


if __name__ == "__main__":
    data = {coin: track_record(symbol) for coin, symbol in COINS.items()}
    OUTPUT.write_text(json.dumps(data, separators=(",", ":")))  # no spaces: smaller file
    for coin, result in data.items():
        print(coin, len(result["days"]), "days, RMSE", result["scores"])
    print(f"Saved {OUTPUT}")
