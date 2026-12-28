# volcast

Pick a date and see what 10 crypto coins cost that day, and what happened the day after. Pick today and you get a forecast: **how much Bitcoin or Ethereum could move in the next 24 hours**. The size of the move, not the direction.

The forecast comes from a small machine learning model. Over 135 test days, its error was 12% lower than simply assuming tomorrow will be like today.

![The volcast app. On the left, the date and a list of 10 coins with their prices. On the right, a black line shows Bitcoin's last 24 hours, and an orange shape shows where the price will probably stay in the next 24 hours.](docs/dashboard.png)

- **Today:** live prices in ₹ or $, and the forecast. The orange shape is where the price will probably stay.
- **A past date:** that day's prices, what the model expected, and what really happened. The model only uses what was known by then. Prices go back to 2021, forecasts to June 2026.

Want to try it? See [Run it](#run-it).

## The problem

Say you have ₹50,000 of laptop money in Bitcoin. On a calm 1% day it might gain or lose about ₹500. On a wild 4% day, about ₹2,000. If you knew tonight which kind of day tomorrow will be, you could decide how much to leave in.

Up or down is close to a coin toss. The size of the move is easier to predict, because wild days tend to come in groups.

volcast measures that size with one number per day, the **swing**, built from the day's 1,440 one-minute price moves. Finance calls it realized volatility. A usual day for Bitcoin is about 2%.

## One real day

Friday, 21 August 2026 was wild: Bitcoin's swing was 4.10%. What would you expect on Saturday?

| Method | How it decides | Forecast for Saturday |
|---|---|---|
| Naive | Same as today | 4.10% |
| 7-day average | Average of the last 7 days | 2.03% |
| **HAR** (this project's model) | Weighs today, the last 7 days and the last 30 days | **3.28%** |
| What really happened | | 2.77% |

HAR is a linear regression that learns from past days how much to trust each of its three inputs. It has learned that the day after a wild day is usually still rough, but calmer.

To see this day in the app, pick 21 August 2026. Its numbers are a little different, because a day in the app starts at midnight where you are, and here it starts at midnight UTC.

## Results

One day proves nothing, so the real test is 135 days per coin, from 19 June to 31 October 2026. For each day, the model trains on all the days before it (200 at the start), makes a forecast, and only then sees the answer.

The score is RMSE, in percentage points: the typical miss, with big misses counted extra. Lower is better.

| | Bitcoin | Ethereum |
|---|---|---|
| Naive | 0.695 | 0.943 |
| 7-day average | 0.653 | 0.901 |
| **HAR** | **0.609** | **0.832** |

HAR's error is 12% lower than the naive forecast's on both coins. It is also 7 to 8% lower than the 7-day average's, but that lead is shakier, as the next section shows.

The days in this test start at midnight UTC, but people open the app at any time. So [`any_hour.py`](src/volcast/any_hour.py) repeats the test with days that start at each of the 24 hours. HAR's error is 11 to 13% lower than the naive forecast's every time. And on about 8 days out of 10, the price ended the day inside the forecast.

## Where it falls short

- **It can't see a jump coming.** On 19 August all three methods said about 1% for Bitcoin, and the day came in at 3.6%. HAR can only react the day after.
- **In calm weeks, the 7-day average is about as good.** Most of HAR's lead over it comes from one burst, 19 to 22 August, which includes the Saturday above. Without those four days the two are level on Bitcoin (0.563 for HAR, 0.561 for the average) and close on Ethereum (0.725 and 0.736). HAR's lead over the naive forecast holds.
- **It has seen one year and two coins.** The coins mostly swing together, so that is closer to one test than two.

## How it works

The data is Binance's [public one-minute prices](https://github.com/binance/binance-public-data) from November 2025 to October 2026: 525,600 minutes per coin, with none missing.

| File | What it does |
|---|---|
| [`download.sh`](scripts/download.sh) | Downloads the 24 monthly files and checks each one against Binance's checksum |
| [`data.py`](src/volcast/data.py) | Joins them into one table per coin and counts missing minutes |
| [`features.py`](src/volcast/features.py) | Works out each day's swing: square the one-minute moves, add them up, take the square root |
| [`baseline.py`](src/volcast/baseline.py) | The naive forecast, and the error measures (RMSE and MAE) |
| [`har.py`](src/volcast/har.py) | HAR's three inputs, and a quick first test on the last 20% of days |
| [`walk_forward.py`](src/volcast/walk_forward.py) | The walk-forward test: the 135 days above, one at a time |
| [`any_hour.py`](src/volcast/any_hour.py) | The same test, with days that start at any hour |
| [`swings.py`](src/volcast/swings.py) | Saves every day's swing in one small file, `swings.csv`, for the app to learn from |
| [`forecast.py`](src/volcast/forecast.py) | Forecasts the 24 hours after any moment: trains the model on the days before it, and gets the last 31 days of prices from Binance |
| [`app.py`](src/volcast/app.py) | The app's server: gives the page its forecasts |
| [`web/src/`](web/src) | The page. `App.jsx` is the whole screen, and each part has its own file |

**How the parts talk.** The page asks Binance for prices by itself. A forecast needs a lot more: 44,640 one-minute prices. So the page asks the Python server, at `/api/forecast/BTC`. The server downloads those prices, trains the model on the days that were over by then, and sends back one number. It keeps the prices of finished days, so the next forecast is faster.

Built with Python, pandas, scikit-learn and FastAPI, and with React and Tailwind CSS for the page. HAR (heterogeneous autoregressive) comes from [Corsi, 2009](https://doi.org/10.1093/jjfinec/nbp001). That paper averages over 5 and 22 working days. Crypto trades every day, so here it is 7 and 30.

## Run it

You need [uv](https://docs.astral.sh/uv/getting-started/installation/) for the Python part and [Node.js](https://github.com/nvm-sh/nvm#installing-and-updating) 22.12 or newer for the page.

```bash
git clone https://github.com/shivansh-arch/volcast.git
cd volcast/web
npm install          # downloads React and Tailwind
npm run build        # builds the page
cd ..
uv run volcast       # starts the app
```

Now open <http://localhost:8000>. The first forecast takes a few seconds, because the server has to download 31 days of prices.

**Change the page.** Keep `uv run volcast` running. In a second terminal, run `npm run dev` inside `web/` and open <http://localhost:5173>. It shows every change as soon as you save.

**Repeat the tests.** The app doesn't need this. It learns from `swings.csv`, which is already in this repo. It needs Linux or WSL, with `wget`:

```bash
bash scripts/download.sh                 # 24 files, 50 MB
uv run python -m volcast.data            # builds one clean table per coin
uv run python -m volcast.walk_forward    # runs the 135-day test
uv run python -m volcast.any_hour        # runs it for all 24 start hours
uv run python -m volcast.swings          # saves the swings the app learns from
```

`walk_forward` prints the scores in the results table as fractions, so 0.609 shows up as 0.00609.

## What's next

1. **Tell the model about weekends.** Bitcoin's average swing is 1.5% on weekend days and 2.4% on weekdays, and HAR doesn't look at the calendar yet.
2. **Test that on November 2026.** The weekend pattern was found using the full year, test days included, so it needs a month the project has never touched. That's why the app shows no forecast for November.
3. **Put it online**, with a CI/CD pipeline that tests and deploys every change.
