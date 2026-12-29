"""The diary: save one forecast per coin every day, and mark it when that day is over.

Run from the repo root:  uv run python -m volcast.diary
"""

from pathlib import Path

import pandas as pd

from volcast.forecast import DAY, forecast, prices_before
from volcast.swings import COINS

DIARY_FILE = Path(__file__).parent / "diary.csv"
COLUMNS = ["for_day", "coin", "forecast", "written_at", "real_move", "result"]


def judge(forecast: float, real_move: float) -> str:
    """A hit means the price ended inside the forecast, up or down."""
    return "hit" if abs(real_move) <= forecast else "miss"


def get_real_move(coin: str, day: pd.Timestamp) -> float:
    """How far the price moved from the start to the end of that day, in percent."""
    close = prices_before(coin + "USDT", day + DAY)["close"]
    start = close[close.index < day].iloc[-1]  # the last price before the day began
    return round(100 * (close.iloc[-1] / start - 1), 2)


def update(diary: pd.DataFrame, now: pd.Timestamp) -> pd.DataFrame:
    today = now.floor("D")

    # 1. Mark the old forecasts whose day is over. We never touch the forecast itself.
    for i, row in diary[diary["result"].isna()].iterrows():
        day = pd.Timestamp(row["for_day"], tz="UTC")
        if day < today:
            move = get_real_move(row["coin"], day)
            diary.loc[i, "real_move"] = move
            diary.loc[i, "result"] = judge(row["forecast"], move)

    # 2. Write today's forecasts, once. After 6 hours it's too late to be fair.
    name = f"{today:%Y-%m-%d}"
    if name in set(diary["for_day"]) or now - today > pd.Timedelta(hours=6):
        print("No new forecasts: already written, or too late today")
        return diary
    for coin in COINS:
        number = forecast(coin, today)  # uses only prices from before today
        diary.loc[len(diary)] = [name, coin, number, f"{now:%Y-%m-%d %H:%M}", None, None]
    print("Wrote the forecasts for", name)
    return diary


if __name__ == "__main__":
    if DIARY_FILE.exists():
        text = {"for_day": str, "coin": str, "written_at": str, "result": str}
        diary = pd.read_csv(DIARY_FILE, dtype=text)
    else:
        diary = pd.DataFrame(columns=COLUMNS)
    update(diary, pd.Timestamp.now("UTC")).to_csv(DIARY_FILE, index=False)
