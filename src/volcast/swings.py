"""Save every day's swing and move since 2020, for all 10 coins, in two small files.

The app learns from swings.csv. big_test.py needs both. They are already in this repo, so
you only need this to add new months. It downloads 1.4 GB, but keeps only the results.

Run from the repo root:  uv run python -m volcast.swings
"""

from concurrent.futures import ThreadPoolExecutor
from io import BytesIO

import httpx
import pandas as pd

from volcast.data import COLS
from volcast.features import realized_vol

COINS = ["BTC", "ETH", "SOL", "XRP", "BNB", "DOGE", "TRX", "LTC", "ADA", "UNI"]
MONTHS = pd.period_range("2020-01", "2026-10", freq="M")
URL = "https://data.binance.vision/data/spot/monthly/klines/{0}/1m/{0}-1m-{1}.zip"
binance = httpx.Client(timeout=60)  # keeps the connection open, so many downloads go fast


def get_month(symbol: str, month: pd.Period) -> pd.DataFrame | None:
    """One month of one-minute prices, or None if the coin was not on Binance yet."""
    answer = binance.get(URL.format(symbol, month))
    if answer.status_code == 404:
        return None
    answer.raise_for_status()
    file = BytesIO(answer.content)
    df = pd.read_csv(file, compression="zip", names=COLS, usecols=["open_time", "close"])
    unit = "us" if month.year >= 2025 else "ms"  # Binance switched to microseconds in 2025
    df["open_time"] = pd.to_datetime(df["open_time"], unit=unit, utc=True)
    return df.set_index("open_time")


if __name__ == "__main__":
    swings, moves = {}, {}
    for coin in COINS:
        with ThreadPoolExecutor(8) as pool:  # 8 downloads at the same time
            months = pool.map(lambda month: get_month(coin + "USDT", month), MONTHS)
            prices = pd.concat([df for df in months if df is not None])

        swings[coin] = realized_vol(prices)
        moves[coin] = prices["close"].resample("1D").last().pct_change()
        print(f"{coin}: {len(swings[coin])} days, from {prices.index[0]:%d %b %Y}")

    for name, table in {"swings": swings, "moves": moves}.items():
        pd.DataFrame(table).to_csv(
            f"src/volcast/{name}.csv", index_label="day", date_format="%Y-%m-%d", float_format="%.6f"
        )
