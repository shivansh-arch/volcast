"""The app's server. Start it from the repo root:  uv run volcast

/                                          the page (React, built into web/dist)
/api/forecasts                             how far every coin could move in the next 24 hours
/api/forecast/BTC                          the same, only for Bitcoin
/api/forecast/BTC?at=2026-08-21T18:30Z     the same, asked at a moment in the past
/api/diary                                 every forecast we saved, and how it ended
/docs                                      a page to try the API, made by FastAPI
"""

import csv
import os
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from pathlib import Path

import httpx
import pandas as pd
import uvicorn
from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import JSONResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles

from volcast.diary import DIARY_FILE
from volcast.forecast import forecast
from volcast.swings import COINS

PAGE = Path("web/dist")

# Vercel can keep copies of our answers close to the visitors, so that they come at once and our
# server can rest. This header says how long to keep one, in seconds.
KEEP = "CDN-Cache-Control"

app = FastAPI(title="volcast")


@app.get("/api/forecasts")
def get_forecasts(answer: Response) -> dict[str, float | None]:
    now = pd.Timestamp.now("UTC").floor("min")
    with ThreadPoolExecutor(len(COINS)) as coins:  # all coins at the same time
        forecasts = dict(zip(COINS, coins.map(lambda coin: forecast(coin, now), COINS)))
    # A copy is good for 10 minutes. After that, and for up to 6 hours, a visitor still gets the
    # old copy at once, and it makes our server work out a new one for the next visitor.
    answer.headers[KEEP] = "max-age=600, stale-while-revalidate=21600"
    return forecasts


@app.get("/api/forecast/{coin}")
def get_forecast(coin: str, answer: Response, at: datetime | None = None) -> dict:
    if coin not in COINS:
        raise HTTPException(404, f"No forecast for {coin}. We have {', '.join(COINS)}.")
    now = pd.Timestamp.now("UTC").floor("min")
    moment = min(pd.to_datetime(at or now, utc=True).floor("min"), now)
    number = forecast(coin, moment)
    if moment < now:  # the past never changes, so keep it for a year
        answer.headers[KEEP] = "max-age=31536000"
    return {"forecast": number}


@app.exception_handler(httpx.HTTPError)
def no_prices(request: Request, error: httpx.HTTPError) -> JSONResponse:
    return JSONResponse({"detail": "Can't get prices from Binance right now."}, status_code=503)


@app.get("/api/diary")
def get_diary() -> list[dict]:
    with open(DIARY_FILE) as file:  # read it every time, because it grows every day
        return list(csv.DictReader(file))


DAILY_JOB = "https://api.github.com/repos/shivansh-arch/volcast/actions/workflows/daily.yml/dispatches"


@app.post("/api/start-daily-job")
def start_daily_job(request: Request) -> dict:
    secret = os.getenv("CRON_SECRET")
    sent = request.headers.get("authorization")
    if not secret or sent != f"Bearer {secret}":
        raise HTTPException(401, "Only the timer can do this.")
    answer = httpx.post(
        DAILY_JOB,
        headers={"Authorization": f"Bearer {os.getenv('GITHUB_TOKEN')}"},
        json={"ref": "master"},
    )
    if not answer.is_success:
        raise HTTPException(502, f"GitHub said no: {answer.status_code}")
    return {"started": True}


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
    # On your laptop: only you can open it, on port 8000. A host chooses its own.
    uvicorn.run(app, host=os.getenv("HOST", "127.0.0.1"), port=int(os.getenv("PORT", "8000")))
