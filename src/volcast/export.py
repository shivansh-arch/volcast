"""Run the model and save every number the web page shows in web/data.json.

Run from the repo root:  uv run python -m volcast.export
"""

import json
from pathlib import Path

import numpy as np
import pandas as pd

from volcast.baseline import rmse
from volcast.features import log_returns, realized_vol
from volcast.har import har_features
from volcast.walk_forward import walk_forward

OUTPUT = Path("web/data.json")
COINS = {"BTC": "BTCUSDT", "ETH": "ETHUSDT"}

# Short name in data.json -> column in our table.
METHODS = {"har": "har", "naive": "daily", "week": "weekly"}

# The wild days of August 2026. The page also shows the scores without them.
AUGUST_JUMP = pd.date_range("2026-08-19", "2026-08-22", tz="UTC")


def forecast_table(prices: pd.DataFrame) -> pd.DataFrame:
    """One row per forecast: every test day, then the first day we have no prices for."""
    rv = realized_vol(prices)

    # Add an empty day at the end. Its swing is unknown (NaN), but har_features can
    # still fill in its inputs, because they only look at the days before it.
    next_day = rv.index[-1] + pd.Timedelta(days=1)
    rv.loc[next_day] = np.nan

    df = har_features(rv)
    df["har"] = walk_forward(df)  # for the empty day it trains on every day we know
    return df.dropna(subset=["har"])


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


def build_coin(symbol: str) -> dict:
    prices = pd.read_parquet(f"data/processed/{symbol}.parquet")
    table = forecast_table(prices)
    paths = price_paths(prices)

    days = []
    for date, row in table.iterrows():
        day = {"date": date.strftime("%Y-%m-%d")}
        for name, column in METHODS.items():
            day[name] = round(row[column] * 100, 2)

        # The newest day has no prices yet, so it only gets the forecasts.
        if date in paths:
            path = paths[date]
            day["real"] = round(row["rv"] * 100, 2)
            day["inside"] = bool(abs(path[-1]) <= row["har"] * 100)
            day["path"] = [round(p, 2) for p in path]
        days.append(day)

    tested = table.dropna()  # only the days where we know what happened
    return {
        "scores": scores(tested),
        "scores_without_jump": scores(tested.drop(AUGUST_JUMP)),
        "days": days,
    }


if __name__ == "__main__":
    data = {coin: build_coin(symbol) for coin, symbol in COINS.items()}
    OUTPUT.write_text(json.dumps(data, separators=(",", ":")))  # no spaces: smaller file

    for coin, result in data.items():
        newest = result["days"][-1]
        print(f"{coin}: forecast for {newest['date']} is {newest['har']}%, RMSE {result['scores']}")
    print(f"Saved {OUTPUT}")
