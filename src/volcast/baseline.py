
import numpy as np
import pandas as pd
from volcast.features import realized_vol


def naive_forecast(rv: pd.Series) -> pd.Series:
    # Tomorrow's forecast = today's realized volatility
    return rv.shift(1)


def rmse(y_true, y_pred) -> float:
    # Root Mean Squared Error
    return np.sqrt(np.mean((y_true - y_pred) ** 2))


def mae(y_true, y_pred) -> float:
    # Mean Absolute Error
    return np.mean(np.abs(y_true - y_pred))


if __name__ == "__main__":
    df = pd.read_parquet("data/processed/BTCUSDT.parquet")

    rv = realized_vol(df)
    pred = naive_forecast(rv)

    # Remove rows where prediction is NaN
    valid = pred.notna()
    y = rv[valid]
    pred = pred[valid]

    print("RMSE:", rmse(y, pred))
    print("MAE:", mae(y, pred))
