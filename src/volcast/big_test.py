"""Test the app's model on all 10 coins and every day since 2021.

It is the walk-forward test again, on a much longer table. For each day, the model trains
on all the days before it, makes a forecast, and only then sees the answer.

Run from the repo root:  uv run python -m volcast.big_test
"""

import pandas as pd

from volcast.baseline import rmse
from volcast.har import har_features
from volcast.walk_forward import walk_forward


def read(name: str) -> pd.DataFrame:
    return pd.read_csv(f"src/volcast/{name}.csv", index_col="day", parse_dates=True)


if __name__ == "__main__":
    swings, moves = read("swings"), read("moves")
    for coin in swings:
        df = har_features(swings[coin])
        df["har"] = walk_forward(df)
        df["move"] = moves[coin].abs()  # how far from its start the price ended that day
        test = df["2021":].dropna()

        naive, week, har = [rmse(test["rv"], test[guess]) * 100 for guess in ["daily", "weekly", "har"]]
        inside = (test["move"] <= test["har"]).mean()  # days that ended inside the forecast
        print(
            f"{coin:5}{len(test)} days  naive {naive:.2f}  7-day average {week:.2f}  "
            f"HAR {har:.2f}, {1 - har / naive:.0%} lower than naive  inside {inside:.0%}"
        )
