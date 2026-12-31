# volcast

**Open it: [volcast-dusky.vercel.app](https://volcast-dusky.vercel.app)**

Pick a date and see what 10 crypto coins cost that day, how much a model expected them to move the next day, and what really happened. Pick today and you get a forecast for the next 24 hours: **how much the price could move**. The size of the move, not the direction.

The forecast comes from a small machine learning model. In a test on 10 coins and every day since 2021, its error was 5 to 15% lower than simply assuming tomorrow will be like today.

![The volcast app. On the left, the date and a list of 10 coins, each with its price and its forecast. On the right, a black line shows Bitcoin's last 24 hours, and an orange shape shows where the price will probably stay in the next 24 hours.](docs/dashboard.png)

- **Today:** live prices in ₹ or $, and a forecast for every coin. The orange shape is where the price will probably stay.
- **A past date:** that day's prices, what the model expected, and what really happened. The model only uses what was known by then. You can go back to 2021.
- **Track record:** every morning, volcast writes down a forecast for each coin. A day later, it checks which ones were right. The page shows them all, the wrong ones too.

Want to run it yourself? See [Run it](#run-it).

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

To see this day in the app, pick 21 August 2026. Its numbers are a little different, for two reasons: the app has learned from more days, and its days start at midnight where you are, not at midnight UTC.

## Results

One day proves nothing, so the first test is 135 days per coin, from 19 June to 31 October 2026. For each day, the model trains on all the days before it (200 at the start), makes a forecast, and only then sees the answer.

The score is RMSE, in percentage points: the typical miss, with big misses counted extra. Lower is better.

| | Bitcoin | Ethereum |
|---|---|---|
| Naive | 0.695 | 0.943 |
| 7-day average | 0.653 | 0.901 |
| **HAR** | **0.609** | **0.832** |

HAR's error is 12% lower than the naive forecast's on both coins. It is also 7 to 8% lower than the 7-day average's, but over 135 days that second lead could still be luck.

So [`big_test.py`](src/volcast/big_test.py) runs the same test on 10 coins and every day from 2021 to October 2026, about 21,000 days in total. HAR beats both simple methods on every coin:

| | Naive | 7-day average | HAR | Ended inside the forecast |
|---|---|---|---|---|
| Bitcoin | 1.26 | 1.21 | **1.11** | 75% of days |
| Ethereum | 1.61 | 1.59 | **1.43** | 74% |
| Solana | 2.17 | 2.39 | **2.01** | 75% |
| XRP | 2.69 | 2.63 | **2.38** | 79% |
| BNB | 1.60 | 1.63 | **1.45** | 77% |
| Dogecoin | 3.69 | 4.01 | **3.50** | 79% |
| Tron | 1.47 | 1.48 | **1.33** | 77% |
| Litecoin | 2.32 | 2.10 | **1.99** | 77% |
| Cardano | 2.65 | 2.42 | **2.28** | 78% |
| Uniswap | 2.56 | 2.29 | **2.18** | 76% |

The errors are bigger here because the earlier years were much wilder. The last column shows how often the price ended the next day inside the app's orange shape: about 3 days out of 4.

The days in both tests start at midnight UTC, but people open the app at any time. So [`any_hour.py`](src/volcast/any_hour.py) tries days that start at each of the 24 hours, on Bitcoin's and Ethereum's last year. HAR's error is 9 to 11% lower than the naive forecast's every time.

## Where it falls short

- **It can't see a jump coming.** On 19 August all three methods said about 1% for Bitcoin, and the day came in at 3.6%. HAR can only react the day after.
- **In calm weeks, the 7-day average is about as good.** In the first test, most of HAR's lead over it comes from one burst, 19 to 22 August, which includes the Saturday above. Without those four days the two are level on Bitcoin (0.563 for HAR, 0.561 for the average) and close on Ethereum (0.725 and 0.736). HAR's lead over the naive forecast holds.
- **The coins move together.** When Bitcoin has a wild day, the others usually do too. So 10 coins count for less than 10 separate tests.

## How it works

The data is Binance's [public one-minute prices](https://github.com/binance/binance-public-data). The first test uses November 2025 to October 2026: 525,600 minutes per coin, with none missing. The big test uses every day since 2020. The app's model also learns from the newest days, because yesterday is added every morning.

| File | What it does |
|---|---|
| [`download.sh`](scripts/download.sh) | Downloads the 24 monthly files and checks each one against Binance's checksum |
| [`data.py`](src/volcast/data.py) | Joins them into one table per coin and counts missing minutes |
| [`features.py`](src/volcast/features.py) | Works out each day's swing: square the one-minute moves, add them up, take the square root |
| [`baseline.py`](src/volcast/baseline.py) | The naive forecast, and the error measures (RMSE and MAE) |
| [`har.py`](src/volcast/har.py) | HAR's three inputs, and a quick first test on the last 20% of days |
| [`walk_forward.py`](src/volcast/walk_forward.py) | The walk-forward test: the 135 days above, one at a time |
| [`swings.py`](src/volcast/swings.py) | Works out every day's swing for 10 coins since 2020, and saves them in one small file, `swings.csv` |
| [`big_test.py`](src/volcast/big_test.py) | The walk-forward test on that file: 10 coins, about 21,000 days |
| [`any_hour.py`](src/volcast/any_hour.py) | The test again, with days that start at any hour |
| [`forecast.py`](src/volcast/forecast.py) | Forecasts the 24 hours after any moment: trains the model on the days before it, and gets the last 31 days of prices from Binance |
| [`update_swings.py`](src/volcast/update_swings.py) | Adds every finished day to `live_swings.csv`, the file the app's model learns from |
| [`diary.py`](src/volcast/diary.py) | Writes one forecast per coin into `diary.csv` every day, and marks it a day later: hit or miss |
| [`app.py`](src/volcast/app.py) | The app's server: gives the page its forecasts and the diary |
| [`save_prices.py`](src/volcast/save_prices.py) | Downloads last month's prices ahead of time, so that a new server answers fast |
| [`web/src/`](web/src) | The page. `App.jsx` is the frame around the two pages, `Forecast.jsx` and `TrackRecord.jsx`. Each smaller part has its own file |
| [`tests.yml`](.github/workflows/tests.yml) | GitHub runs the tests on every push |
| [`daily.yml`](.github/workflows/daily.yml) | GitHub runs `update_swings.py` and `diary.py` every morning, and saves the result in this repo |
| [`Dockerfile`](Dockerfile) | Packs the page, the server and all their packages into one image, which runs the same on any computer |
| [`vercel.toml`](vercel.toml) | Tells Vercel, a web host, how to put volcast online |

**How the parts talk.** The page asks Binance for prices by itself. A forecast needs a lot more: 44,640 one-minute prices per coin. So the page asks the Python server: at `/api/forecasts` for all 10 coins today, or at an address like `/api/forecast/BTC?at=2026-08-21T18:30Z` for one coin in the past. The server gets those prices, trains the model on the days that were over by then, and sends back the numbers. It remembers the prices, so the next time it only downloads the newest ones. The track record comes from the same server, at `/api/diary`. On the live site, that server falls asleep when nobody needs it, so the first answer after a quiet time takes about 8 seconds.

**What happens every morning.** A new day starts at 5:30 am in India, which is midnight UTC. GitHub should start the daily job every hour, but it can be hours late or skip a run. So the first run after 5:30 am does the work, and the others find nothing new. First, `update_swings.py` adds yesterday, so the model learns from it. Then `diary.py` marks yesterday's forecasts and writes today's. It uses only prices from before the day began, and it never changes a forecast afterwards. After 11:30 am it writes no forecast for that day, because that would be too late to be fair. The new files are saved in this repo, and every change here goes online by itself, so the live site has the new day a few minutes later.

Built with Python, pandas, scikit-learn and FastAPI, and with React and Tailwind CSS for the page. The coin logos come from [cryptocurrency-icons](https://github.com/spothq/cryptocurrency-icons), which are free to use. The price data comes from [Binance Vision](https://data.binance.vision), under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/): free to use, but not for business. `swings.csv`, `moves.csv` and `live_swings.csv` are calculated from it and carry the same licence. HAR (heterogeneous autoregressive) comes from [Corsi, 2009](https://doi.org/10.1093/jjfinec/nbp001). That paper averages over 5 and 22 working days. Crypto trades every day, so here it is 7 and 30.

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

Now open <http://localhost:8000>. The first forecasts take a few seconds, because the server has to download 31 days of prices for each coin, about 25 MB in all.

**Or use Docker.** Then you don't need uv or Node, only [Docker](https://docs.docker.com/get-started/get-docker/). In the `volcast` folder:

```bash
docker build -t volcast .         # packs everything into one image, called volcast
docker run -p 8000:80 volcast     # starts it, at http://localhost:8000 again
```

**Get the newest days.** This repo gets a new day every morning, for the track record and for the model. To have it in your copy too, run `git pull` and start the app again.

**Change the page.** Keep `uv run volcast` running. In a second terminal, run `npm run dev` inside `web/` and open <http://localhost:5173>. It shows every change as soon as you save.

**Repeat the tests.** The big test works right away and takes about a minute:

```bash
uv run python -m volcast.big_test
```

The first test needs the one-minute prices, so download them first. This part needs Linux or WSL, with `wget`:

```bash
bash scripts/download.sh                 # 24 files, 50 MB
uv run python -m volcast.data            # builds one clean table per coin
uv run python -m volcast.walk_forward    # runs the 135-day test
uv run python -m volcast.any_hour        # tries all 24 start hours
```

`walk_forward` prints the scores in the results table as fractions, so 0.609 shows up as 0.00609.

## What's next

1. **Tell the model about weekends.** Bitcoin's average swing is 1.5% on weekend days and 2.4% on weekdays, and HAR doesn't look at the calendar yet.
2. **Test that on November 2026.** The weekend pattern was found using the full year, test days included, so it needs a month no test has touched. The app shows forecasts for November, but nobody has scored them yet.
3. **Let the tests guard the live site.** Every change on `master` goes online by itself, even if a test fails. It should wait for the tests first.
4. **Add a login**, and a page for the coins you own: how much could they move by tomorrow, in rupees?
