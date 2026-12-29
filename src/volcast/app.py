"""The app's server. Start it from the repo root:  uv run volcast

/                                          the page (React, built into web/dist)
/api/forecast/BTC                          how far Bitcoin could move in the next 24 hours
/api/forecast/BTC?at=2026-08-21T18:30Z     the same, asked at a moment in the past
/api/diary                                 every forecast we saved, and how it ended
/docs                                      a page to try the API, made by FastAPI
"""

import csv
from datetime import datetime
from pathlib import Path

import httpx
import pandas as pd
import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.responses import PlainTextResponse
from fastapi.staticfiles import StaticFiles

from volcast.diary import DIARY_FILE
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


@app.get("/api/diary")
def get_diary() -> list[dict]:
    with open(DIARY_FILE) as file:  # read it every time, because it grows every day
        return list(csv.DictReader(file))


if PAGE.exists():
    app.mount("/", StaticFiles(directory=PAGE, html=True))
else:

    @app.get("/", response_class=PlainTextResponse)
    def get_help() -> str:
        return (
            "The page isn't built yet. Stop the server with Ctrl+C, then run:\n\n"
            "cd web && npm install && npm run build && cd ..\n"
            "uv run volcast\n"
        )


def main() -> None:
    uvicorn.run(app, port=8000)
