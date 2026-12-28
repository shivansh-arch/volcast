"""The app's server. Start it from the repo root:  uv run volcast

/                                          the page (React, built into web/dist)
/api/forecast/BTC                          how far Bitcoin could move in the next 24 hours
/api/forecast/BTC?at=2026-08-21T18:30Z     the same, asked at a moment in the past
/docs                                      a page to try the API, made by FastAPI
"""

from datetime import datetime
from pathlib import Path

import httpx
import pandas as pd
import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles

from volcast.forecast import forecast, swings

PAGE = Path("web/dist")

app = FastAPI(title="volcast")


@app.get("/api/forecast/{coin}")
def get_forecast(coin: str, at: datetime | None = None) -> dict:
    if coin not in swings:
        raise HTTPException(404, f"No forecast for {coin}. We have {', '.join(swings)}.")
    now = pd.Timestamp.now("UTC")
    moment = min(pd.to_datetime(at or now, utc=True), now).floor("min")
    try:
        return {"forecast": forecast(coin, moment)}
    except httpx.HTTPError:
        raise HTTPException(503, "Can't get prices from Binance right now.")


if PAGE.exists():
    app.mount("/", StaticFiles(directory=PAGE, html=True))


def main() -> None:
    if not PAGE.exists():
        print("The page isn't built yet. Run:  cd web && npm install && npm run build")
    uvicorn.run(app, port=8000)
