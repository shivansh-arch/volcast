"""Save every day's swing in swings.csv, so the app can train without the big price files.

Run from the repo root:  uv run python -m volcast.swings
"""

import pandas as pd

from volcast.features import realized_vol

if __name__ == "__main__":
    swings = pd.DataFrame({
        coin: realized_vol(pd.read_parquet(f"data/processed/{coin}USDT.parquet"))
        for coin in ["BTC", "ETH"]
    })
    swings.to_csv("src/volcast/swings.csv", index_label="day", date_format="%Y-%m-%d")
    print(swings)
