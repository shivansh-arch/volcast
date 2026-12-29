"""Download last month's prices ahead of time, so that a new server can answer fast.

This runs while the live site is being built. On your laptop you don't need it.
Run from the repo root:  uv run python -m volcast.save_prices
"""

import httpx
import pandas as pd

from volcast.forecast import SAVED_FILE, download, half_days, pool
from volcast.swings import COINS


def recent_prices(moment: pd.Timestamp) -> dict:
    """The 31 days before that moment, for every coin: {(symbol, start, end): prices, ...}"""
    pieces = [piece for coin in COINS for piece in half_days(coin + "USDT", moment)]
    return dict(zip(pieces, pool.map(lambda piece: download(*piece), pieces)))


if __name__ == "__main__":
    try:
        prices = recent_prices(pd.Timestamp.now("UTC").floor("12h"))  # only half days that are over
        pd.to_pickle(prices, SAVED_FILE)
        print("Saved", len(prices), "half days of prices")
    except httpx.HTTPError as error:
        print("Can't get prices from Binance, so the first forecast will be slow:", error)
