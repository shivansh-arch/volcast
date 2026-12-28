import pandas as pd
from sklearn.linear_model import LinearRegression

from volcast.baseline import mae, rmse
from volcast.features import realized_vol
from volcast.har import har_features

FEATURES = ["daily", "weekly", "monthly"]


def walk_forward(df: pd.DataFrame, start: int = 200) -> pd.Series:
    preds = []
    for i in range(start, len(df)):
        train = df.iloc[:i]      # TODO 1: all rows BEFORE row i
        today = df.iloc[[i]]      # the one day we guess
        model = LinearRegression()
        model.fit(train[FEATURES], train["rv"])
        preds.append(model.predict(today[FEATURES])[0])
    return pd.Series(preds, index=df.index[start:])


if __name__ == "__main__":
    for symbol in ["BTCUSDT", "ETHUSDT"]:
        prices = pd.read_parquet(f"data/processed/{symbol}.parquet")
        df = har_features(realized_vol(prices))
        pred = walk_forward(df)
        test = df.loc[pred.index]
        print("==", symbol, "test days:", len(test))
        print("Naive RMSE:", rmse(test["rv"], test["daily"]))
        print("HAR   RMSE:", rmse(test["rv"], pred))
        print("Naive MAE:", mae(test["rv"], test["daily"]))
        print("Week RMSE:", rmse(test["rv"], test["weekly"]))
        print("HAR   MAE:", mae(test["rv"], pred))
