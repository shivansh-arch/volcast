import pandas as pd

from volcast.har import har_features

INPUTS = ["daily", "weekly", "monthly"]


def test_no_peeking():
    days = pd.date_range("2025-01-01", periods=40)
    rv = pd.Series(range(1, 41), index=days, dtype=float)
    day = pd.Timestamp("2025-02-05")

    before = har_features(rv).loc[day, INPUTS]

    changed = rv.copy()
    changed.loc[day] = 999  # secretly change the answer
    after = har_features(changed).loc[day, INPUTS]

    assert before.equals(after)  # same inputs = no cheating
