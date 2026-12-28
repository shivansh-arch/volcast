"""The app's server. Start it from the repo root:  uv run volcast

/                 the dashboard (React, built into web/dist)
/api/forecasts    what the model expects in the next 24 hours, for each coin
/docs             a page to try the API, made by FastAPI
"""

import json
from pathlib import Path

import httpx
import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles

from volcast.live import latest_prices, make_forecast
from volcast.train import COINS, MODEL_FILE

DASHBOARD = Path("web/dist")
models = json.loads(MODEL_FILE.read_text())

app = FastAPI(title="volcast")


@app.get("/api/forecasts")
def forecasts() -> dict:
    try:
        return {coin: make_forecast(latest_prices(symbol), models[coin]) for coin, symbol in COINS.items()}
    except httpx.HTTPError:
        raise HTTPException(503, "Can't get fresh prices from Binance right now.")


if DASHBOARD.exists():
    app.mount("/", StaticFiles(directory=DASHBOARD, html=True))


def main() -> None:
    if not DASHBOARD.exists():
        print("No dashboard yet. Build it first:  cd web && npm install && npm run build")
    uvicorn.run(app, port=8000)
