"""Train the model on the whole year and save it in model.json.

HAR is a linear regression, so the saved model is just four numbers per coin.

Run from the repo root:  uv run python -m volcast.train
"""

import json
from pathlib import Path

import pandas as pd
from sklearn.linear_model import LinearRegression

from volcast.features import realized_vol
from volcast.har import har_features
from volcast.walk_forward import FEATURES

COINS = {"BTC": "BTCUSDT", "ETH": "ETHUSDT"}
MODEL_FILE = Path(__file__).parent / "model.json"


def train(symbol: str) -> dict[str, float]:
    prices = pd.read_parquet(f"data/processed/{symbol}.parquet")
    df = har_features(realized_vol(prices))
    model = LinearRegression().fit(df[FEATURES], df["rv"])
    return {"intercept": model.intercept_, **dict(zip(FEATURES, model.coef_))}


if __name__ == "__main__":
    models = {coin: train(symbol) for coin, symbol in COINS.items()}
    MODEL_FILE.write_text(json.dumps(models, indent=2) + "\n")
    print(MODEL_FILE.read_text())
