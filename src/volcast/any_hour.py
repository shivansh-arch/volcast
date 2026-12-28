"""Test the model the way the app uses it: with days that start at any hour.

The 135-day test makes its forecasts at midnight UTC. The app makes them at midnight in
your time zone, or right now. So this repeats the test 24 times, with days that start at
0:00, 1:00, 2:00, ... The 0:00 line is the original test again.

Run from the repo root:  uv run python -m volcast.any_hour
"""

import pandas as pd

from volcast.baseline import rmse
from volcast.features import realized_vol
from volcast.forecast import swings, train
from volcast.har import har_features
from volcast.walk_forward import FEATURES

if __name__ == "__main__":
    for coin in ["BTC", "ETH"]:
        prices = pd.read_parquet(f"data/processed/{coin}USDT.parquet")[["close"]]

        # One model per test day, trained only on the days before it.
        models = {day: train(coin, day) for day in swings.index}
        models = {day: model for day, model in models.items() if model}

        for hour in range(24):
            # Move the clock back, so that our "midnight" falls on this hour.
            moved = prices.set_axis(prices.index - pd.Timedelta(hours=hour))
            df = har_features(realized_vol(moved))
            df["change"] = moved["close"].resample("1D").last().pct_change()

            test = df.loc[df.index.isin(models.keys())].copy()
            if hour > 0:
                test = test[:-1]  # the last day is cut short, because our prices end there
            test["har"] = [models[day].predict(df.loc[[day], FEATURES])[0] for day in test.index]

            naive = rmse(test["rv"], test["daily"]) * 100
            har = rmse(test["rv"], test["har"]) * 100
            inside = test["change"].abs() <= test["har"]  # did the price end inside the forecast?
            print(
                f"{coin} {hour:2}:00  naive {naive:.3f}  HAR {har:.3f}, {1 - har / naive:.1%} lower"
                f"  inside {inside.sum()} of {len(test)} days"
            )
