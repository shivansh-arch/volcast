import pandas as pd
from sklearn.linear_model import LinearRegression

from volcast.baseline import mae, rmse
from volcast.features import realized_vol


def har_features(rv: pd.Series) -> pd.DataFrame:
    df = pd.DataFrame({"rv": rv})
    past = df["rv"].shift(1)  # only past days, no leakage
    df["daily"] = past
    df["weekly"] = past.rolling(7).mean()
    df["monthly"] = past.rolling(30).mean()
    # Drop the first 30 days: not enough history yet. A row with inputs but no "rv"
    # stays, because that is tomorrow, the day we want to forecast.
    return df.dropna(subset=["daily", "weekly", "monthly"])


def evaluate(symbol: str) -> None:
    prices = pd.read_parquet(f"data/processed/{symbol}.parquet")
    rv = realized_vol(prices)
    df = har_features(rv)

    features = ["daily", "weekly", "monthly"]
    split = int(len(df) * 0.8)
    train = df.iloc[:split]
    test = df.iloc[split:]

    model = LinearRegression()
    model.fit(train[features], train["rv"])
    pred = model.predict(test[features])

    print("Train days:", len(train), "Test days:", len(test))
    print("Naive RMSE:", rmse(test["rv"], test["daily"]))
    print("HAR   RMSE:", rmse(test["rv"], pred))
    print("Naive MAE:", mae(test["rv"], test["daily"]))
    print("HAR   MAE:", mae(test["rv"], pred))
    print("Weights:", dict(zip(features, model.coef_)))


if __name__ == "__main__":
    for symbol in ["BTCUSDT", "ETHUSDT"]:
        print("==", symbol)
        evaluate(symbol)
