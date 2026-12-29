"""Forecast the 24 hours after any moment, for each of the 10 coins.

It never cheats. For a date in the past, it goes back in time: the model learns only
from the days before that date, and sees only the prices up to that date.
"""

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import httpx
import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression

from volcast.data import COLS
from volcast.features import realized_vol
from volcast.har import har_features
from volcast.walk_forward import FEATURES

DAY = pd.Timedelta(days=1)
HALF_DAY = pd.Timedelta(hours=12)
TRAIN_DAYS = 200  # the least it learns from, like in the walk-forward test

# One row per day and one column per coin, made by swings.py.
SWINGS_FILE = Path(__file__).parent / "live_swings.csv"
swings = pd.read_csv(SWINGS_FILE, index_col="day", parse_dates=True).tz_localize("UTC")

URL = "https://data-api.binance.vision/api/v3/klines"  # public prices, no account needed
# Up to 32 downloads at the same time. All coins share these 32 connections and keep them open,
# because opening a new one for every request is slow.
pool = ThreadPoolExecutor(32)
binance = httpx.Client(timeout=10, limits=httpx.Limits(max_keepalive_connections=32))
saved = {}  # prices we already downloaded


def train(coin: str, moment: pd.Timestamp) -> LinearRegression | None:
    """The model as it was at that moment. It has only seen days that were over by then."""
    past = swings.index + DAY <= moment
    df = har_features(swings.loc[past, coin])
    if len(df) < TRAIN_DAYS:
        return None
    return LinearRegression().fit(df[FEATURES], df["rv"])


def download(symbol: str, start: pd.Timestamp) -> pd.DataFrame:
    """The one-minute prices of 12 hours. A whole day is too much for one request."""
    if (symbol, start) in saved:
        return saved[symbol, start]

    end = start + HALF_DAY
    answer = binance.get(URL, params={
        "symbol": symbol,
        "interval": "1m",
        "startTime": int(start.timestamp() * 1000),
        "endTime": int(end.timestamp() * 1000) - 1,
        "limit": 1000,
    })
    answer.raise_for_status()
    df = pd.DataFrame(answer.json(), columns=COLS)
    df["open_time"] = pd.to_datetime(df["open_time"], unit="ms", utc=True)
    df = df.set_index("open_time")[["close"]].astype(float)

    if end <= pd.Timestamp.now("UTC"):  # these 12 hours are over, so they can't change
        saved[symbol, start] = df
    return df


def prices_before(symbol: str, moment: pd.Timestamp) -> pd.DataFrame:
    """The one-minute prices of the 31 days before that moment."""
    first = moment - 31 * DAY  # the model needs 30, plus the price just before them
    starts = pd.date_range(first.floor("12h"), moment, freq=HALF_DAY, inclusive="left")
    prices = pd.concat(pool.map(lambda start: download(symbol, start), starts))
    return prices[(prices.index >= first) & (prices.index < moment)]


def forecast(coin: str, moment: pd.Timestamp) -> float | None:
    """How far the price could move in the 24 hours after that moment, in percent."""
    model = train(coin, moment)
    if model is None:
        return None
    prices = prices_before(coin + "USDT", moment)

    # The model knows days that start at midnight. Crypto never closes, so we can move
    # the clock and pretend that this moment is midnight.
    midnight = moment.ceil("D")
    rv = realized_vol(prices.set_axis(prices.index + (midnight - moment)))

    # Add an empty row for the next day. Its swing is unknown, but har_features can
    # fill in its inputs, because they only look at the days before it.
    rv.loc[midnight] = np.nan
    next_day = har_features(rv).loc[[midnight], FEATURES]
    return round(float(model.predict(next_day)[0]) * 100, 2)
