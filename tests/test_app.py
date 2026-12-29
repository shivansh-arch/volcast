"""The server, tested with a fake Binance: fast, and the same result every time."""

import httpx
import pandas as pd
import pytest
from fastapi.testclient import TestClient

from volcast import forecast
from volcast.app import app
from volcast.save_prices import recent_prices
from volcast.swings import COINS

browser = TestClient(app)  # a pretend browser
KEEP = "cdn-cache-control"  # this header lets Vercel keep an answer for the next visitor


class FakeBinance:
    """Answers like Binance, with a made-up price every 10 minutes: 100, 101, 100, 101..."""

    def __init__(self):
        self.asked = 0  # how many requests it got
        self.down = False

    def get(self, url, params):
        self.asked += 1
        if self.down:
            raise httpx.ConnectError("No connection")
        times = range(params["startTime"], params["endTime"], 600_000)
        rows = [[time, 0, 0, 0, 100 + time // 600_000 % 2] + [0] * 7 for time in times]
        return httpx.Response(200, json=rows, request=httpx.Request("GET", url))


@pytest.fixture(autouse=True)
def binance(monkeypatch):
    """Every test starts with a new fake Binance and a server that has no prices yet."""
    fake = FakeBinance()
    monkeypatch.setattr(forecast, "binance", fake)
    monkeypatch.setattr(forecast, "saved", {})
    forecast.download.cache_clear()
    return fake


def test_one_request_brings_every_coin():
    answer = browser.get("/api/forecasts")
    assert list(answer.json()) == COINS
    assert min(answer.json().values()) > 0
    assert KEEP in answer.headers


def test_binance_is_down(binance):
    binance.down = True
    answer = browser.get("/api/forecasts")
    assert answer.status_code == 503
    assert KEEP not in answer.headers  # the next visitor should not get this failure too


def test_only_past_forecasts_are_kept():
    past = browser.get("/api/forecast/BTC?at=2026-12-01T00:00Z")
    now = browser.get("/api/forecast/BTC")
    future = browser.get("/api/forecast/BTC?at=2036-12-01T00:00Z")  # we answer with today's
    assert KEEP in past.headers
    assert KEEP not in now.headers
    assert KEEP not in future.headers


def test_saved_prices_make_the_first_answer_fast(binance, monkeypatch):
    noon = pd.Timestamp("2026-12-01 12:00", tz="UTC")
    monkeypatch.setattr(forecast, "saved", recent_prices(noon - forecast.DAY))  # a day earlier
    forecast.download.cache_clear()
    binance.asked = 0

    forecast.forecast("BTC", noon)
    assert binance.asked == 2  # only the two half days since then, not all 62


def test_memory_has_a_limit():
    assert forecast.download.cache_info().maxsize is not None  # None = remember everything
