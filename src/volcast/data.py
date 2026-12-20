"""Load Binance 1-minute candles (klines) into one clean DataFrame.

Run from the repo root:  uv run python -m volcast.data
"""

from pathlib import Path

import pandas as pd

RAW_DIR = Path("data/raw")
PROCESSED_DIR = Path("data/processed")

# Binance kline zips have no header row, so we name the 12 columns ourselves.
COLS = [
    "open_time", "open", "high", "low", "close", "volume",
    "close_time", "quote_volume", "trades",
    "taker_buy_base", "taker_buy_quote", "ignore",
]


def load(symbol: str = "BTCUSDT") -> pd.DataFrame:
    # 1. Find every monthly zip for this symbol. download.sh saves them flat
    #    in data/raw as e.g. BTCUSDT-1m-2025-11.zip. sorted() so months are in order.
    files = sorted(RAW_DIR.glob(f"{symbol}-1m-*.zip"))
    if not files:
        raise FileNotFoundError(f"No {symbol} zips in {RAW_DIR}. Run scripts/download.sh first.")

    # 2. Read each zip (pandas unzips the single CSV inside) and stack them.
    dfs = [pd.read_csv(f, header=None, names=COLS) for f in files]
    df = pd.concat(dfs, ignore_index=True)

    # 3. Timestamps are microseconds since 1970 -> real datetimes (UTC).
    df["open_time"] = pd.to_datetime(df["open_time"], unit="us", utc=True)

    # 4. Sort by time, drop any duplicate candles, and index by time.
    df = (
        df.sort_values("open_time")
        .drop_duplicates(subset="open_time")
        .set_index("open_time")
    )

    # 5. Count missing candles: consecutive rows should be exactly 1 minute apart.
    #    A 3-minute jump means 2 candles are missing, so (gap / 1min - 1).
    gaps = df.index.to_series().diff()
    missing = (gaps / pd.Timedelta(minutes=1) - 1).clip(lower=0).sum()
    print(f"{symbol}: {len(files)} files, {len(df):,} rows, missing 1-minute candles: {int(missing)}")

    # 6. Save as Parquet: much smaller and faster to reload than CSV.
    output = PROCESSED_DIR / f"{symbol}.parquet"
    output.parent.mkdir(parents=True, exist_ok=True)
    df.to_parquet(output)
    print(f"Saved {output}")

    return df


if __name__ == "__main__":
    df = load("BTCUSDT")
    print(df[["open", "high", "low", "close", "volume"]].head())
