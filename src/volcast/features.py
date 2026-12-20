
import numpy as np
import pandas as pd


def log_returns(df: pd.DataFrame) -> pd.Series:
    log = np.log(df["close"] / df["close"].shift(1))
    r = log
    return r.dropna()


def realized_vol(df: pd.DataFrame, freq: str = "1D") -> pd.Series:
    r = log_returns(df)

    # Square returns and sum them for each day
    rv = (r ** 2).resample(freq).sum()

    # Square root
    return np.sqrt(rv)


if __name__ == "__main__":
    df = pd.read_parquet("data/processed/BTCUSDT.parquet")
    rv = realized_vol(df)

    print(rv.head())
    print("days:", len(rv))
