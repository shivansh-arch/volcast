"""The timer's address, tested with a fake GitHub, so no real job starts."""

import httpx
import pytest
from fastapi.testclient import TestClient

from volcast.app import app

browser = TestClient(app)
TIMER = {"Authorization": "Bearer right-secret"}


@pytest.fixture(autouse=True)
def github(monkeypatch):
    """A fake GitHub that remembers what it was asked. It says yes (204) unless we change that."""
    calls = []
    calls_answer = {"status": 204}

    def post(url, headers, json):
        calls.append({"url": url, "headers": headers, "json": json})
        return httpx.Response(calls_answer["status"])

    monkeypatch.setattr("volcast.app.httpx.post", post)
    monkeypatch.setenv("CRON_SECRET", "right-secret")
    monkeypatch.setenv("GITHUB_TOKEN", "fake-token")
    return calls, calls_answer


def test_the_timer_starts_the_job(github):
    calls, _ = github
    assert browser.post("/api/start-daily-job", headers=TIMER).status_code == 200
    assert len(calls) == 1
    assert calls[0]["json"] == {"ref": "master"}


def test_a_stranger_is_refused(github):
    calls, _ = github
    wrong = {"Authorization": "Bearer wrong-secret"}
    assert browser.post("/api/start-daily-job").status_code == 401
    assert browser.post("/api/start-daily-job", headers=wrong).status_code == 401
    assert calls == []  # GitHub was never asked


def test_no_secret_saved_means_nobody_gets_in(monkeypatch):
    monkeypatch.delenv("CRON_SECRET")
    nobody = {"Authorization": "Bearer None"}
    assert browser.post("/api/start-daily-job", headers=nobody).status_code == 401


def test_we_notice_when_github_refuses(github):
    github[1]["status"] = 403
    assert browser.post("/api/start-daily-job", headers=TIMER).status_code == 502
