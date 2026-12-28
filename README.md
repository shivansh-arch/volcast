# volcast

volcast predicts how much Bitcoin and Ethereum will move tomorrow: the size of the move, not the direction. Over 135 test days, its error was 12% lower than simply assuming tomorrow will be like today.

![The volcast page on 22 August 2026. The forecast for Bitcoin is plus or minus 3.3%, and the price ended the day inside that range.](web/preview.png)

You can open this page on your own laptop in three commands: see [Run it](#run-it).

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

The picture at the top shows this same Saturday.

## Results

One day proves nothing, so the real test is 135 days per coin, from 19 June to 31 October 2026. For each day, the model trains on all the days before it (200 at the start), makes a forecast, and only then sees the answer.

The score is RMSE, in percentage points: the typical miss, with big misses counted extra. Lower is better.

| | Bitcoin | Ethereum |
|---|---|---|
| Naive | 0.695 | 0.943 |
| 7-day average | 0.653 | 0.901 |
| **HAR** | **0.609** | **0.832** |

HAR's error is 12% lower than the naive forecast's on both coins. It is also 7 to 8% lower than the 7-day average's, but that lead is shakier, as the next section shows.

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
| [`export.py`](src/volcast/export.py) | Adds a forecast for the first day with no prices yet, and saves every number the page shows |
| [`web/`](web) | The page. Plain HTML, CSS and JavaScript that read `data.json`, with nothing to build |

Built with Python, pandas and scikit-learn. HAR (heterogeneous autoregressive) comes from [Corsi, 2009](https://doi.org/10.1093/jjfinec/nbp001). That paper averages over 5 and 22 working days. Crypto trades every day, so here it is 7 and 30.

## Run it

**See the page.** Its numbers are saved in this repo, so Python is all you need:

```bash
git clone https://github.com/shivansh-arch/volcast.git
cd volcast
python3 -m http.server 8000 --directory web
```

Now open <http://localhost:8000>. Double-clicking `index.html` won't work, because browsers don't let a page read `data.json` straight from your disk.

**Rebuild the numbers.** You need Linux or WSL, with [uv](https://docs.astral.sh/uv/getting-started/installation/) and `wget`:

```bash
bash scripts/download.sh                 # 24 files, 50 MB
uv run python -m volcast.data            # builds one clean table per coin
uv run python -m volcast.walk_forward    # runs the 135-day test
uv run python -m volcast.export          # saves the page's numbers in web/data.json
```

The test prints the scores in the results table as fractions, so 0.609 shows up as 0.00609.

## What's next

1. **Tell the model about weekends.** Bitcoin's average swing is 1.5% on weekend days and 2.4% on weekdays, and HAR doesn't look at the calendar yet.
2. **Test that on November 2026.** The weekend pattern was found using the full year, test days included, so it needs a month the project has never touched.
3. **Run it every day**, so the forecast is for a real tomorrow. For now the prices stop on 31 October 2026, so the newest forecast is for 1 November, and the page says it isn't live.
