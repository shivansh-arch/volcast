"""Get fresh prices from Binance and forecast the next 24 hours."""

from concurrent.futures import ThreadPoolExecutor
from threading import Lock

import httpx
import numpy as np
import pandas as pd

from volcast.data import COLS
from volcast.features import realized_vol
from volcast.har import har_features

URL = "https://data-api.binance.vision/api/v3/klines"  # public prices, no account needed
PAGE = 1000  # one request returns at most 1,000 minutes
binance = httpx.Client(timeout=10)  # keeps the connection open, so many requests go fast

MINUTE = pd.Timedelta(minutes=1)
DAY = pd.Timedelta(days=1)
HISTORY = 31 * DAY  # 30 days for the model, plus 1 to repeat the forecast of 24 hours ago

saved = {}  # prices we already have, so we only ask Binance for the new minutes
one_at_a_time = Lock()


def download(symbol: str, start: pd.Timestamp) -> pd.DataFrame:
    """One page of one-minute prices, beginning at `start`."""
    params = {"symbol": symbol, "interval": "1m", "limit": PAGE, "startTime": int(start.timestamp() * 1000)}
    answer = binance.get(URL, params=params)
    answer.raise_for_status()
    df = pd.DataFrame(answer.json(), columns=COLS)
    df["open_time"] = pd.to_datetime(df["open_time"], unit="ms", utc=True)
    return df.set_index("open_time")[["close"]].astype(float)


def latest_prices(symbol: str) -> pd.DataFrame:
    """The last 31 days of prices, up to the last full minute."""
    with one_at_a_time:
        now = pd.Timestamp.now("UTC").floor("min")
        old = saved.get(symbol)
        start = now - HISTORY if old is None else old.index[-1] + MINUTE

        pages = pd.date_range(start, now, freq=PAGE * MINUTE, inclusive="left")
        with ThreadPoolExecutor(8) as pool:  # 45 pages the first time, so ask for 8 at once
            new = pool.map(lambda page: download(symbol, page), pages)
        prices = pd.concat([old, *new])

        saved[symbol] = prices[(prices.index >= now - HISTORY) & (prices.index < now)]
        return saved[symbol]


def make_forecast(prices: pd.DataFrame, weights: dict[str, float]) -> dict:
    """Forecast the 24 hours after the last price. All numbers are in percent."""
    # The model learned from days that start at midnight. Crypto never closes, so we can
    # move the clock and pretend it is midnight now. "Yesterday" is then the last 24 hours.
    now = prices.index[-1] + MINUTE
    prices = prices.set_axis(prices.index + (now.ceil("D") - now))
    rv = realized_vol(prices)

    # Add an empty day: the next 24 hours. Its swing is unknown, but har_features can
    # fill in its inputs, because they only look at the days before it.
    rv.loc[rv.index[-1] + DAY] = np.nan
    df = har_features(rv)  # two rows: the last 24 hours and the next 24 hours

    # This is the whole model: multiply and add.
    forecasts = (
        weights["intercept"]
        + weights["daily"] * df["daily"]
        + weights["weekly"] * df["weekly"]
        + weights["monthly"] * df["monthly"]
    )
    before, after = forecasts
    return {
        "time": now.isoformat(),
        "forecast": float(round(after * 100, 2)),
        "usual": float(round(df["monthly"].iloc[-1] * 100, 2)),  # an average day of the last 30
        "forecast_before": float(round(before * 100, 2)),  # what it said 24 hours ago
    }
