"""Check that the model also works the way the app uses it.

The 135-day test trains a new model for every day, and makes its forecasts at midnight
UTC. The app has one model, trained once, and makes a forecast every minute. So this
trains once too, and runs the test 24 times: with days that start at 0:00, 1:00, 2:00, ...

At 0:00 the error is a little higher than in walk_forward.py (Bitcoin: 0.614, not 0.609),
because this model never learns from the newer days.

Run from the repo root:  uv run python -m volcast.any_hour
"""

import pandas as pd
from sklearn.linear_model import LinearRegression

from volcast.baseline import rmse
from volcast.features import realized_vol
from volcast.har import har_features
from volcast.train import COINS
from volcast.walk_forward import FEATURES

TRAIN_DAYS = 200  # the walk-forward test starts with 200 days too

if __name__ == "__main__":
    for coin, symbol in COINS.items():
        prices = pd.read_parquet(f"data/processed/{symbol}.parquet")

        # Train once, on days that start at midnight. That is how the app's model learned.
        train = har_features(realized_vol(prices))[:TRAIN_DAYS]
        model = LinearRegression().fit(train[FEATURES], train["rv"])

        for hour in range(24):
            # Move the clock back, so that our "midnight" falls on this hour.
            moved = prices.set_axis(prices.index - pd.Timedelta(hours=hour))
            rv = realized_vol(moved)
            if hour > 0:
                rv = rv[1:-1]  # the first and the last day are not full days

            df = har_features(rv)
            test = df[df.index > train.index[-1]]  # only days after the training days
            naive = rmse(test["rv"], test["daily"]) * 100
            har = rmse(test["rv"], model.predict(test[FEATURES])) * 100
            print(f"{coin} {hour:2}:00  {len(test)} days  naive {naive:.3f}  HAR {har:.3f}  {1 - har / naive:.1%} lower")
