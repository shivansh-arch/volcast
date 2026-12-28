import { useEffect, useState } from "react";

import { getHistory } from "./api";
import Chart from "./Chart";
import Forecast from "./Forecast";
import { bigMoney, clock, day, money, month } from "./format";
import { useData } from "./hooks";
import { Amount, Change, Facts, Switch, Top } from "./parts";

// interval and limit are Binance's words: how long one step is, and how many steps we want.
// every is the number of hours between two labels under the chart.
const VIEWS = {
  day: { name: "1 day", interval: "5m", limit: 288, every: 12 },
  week: { name: "7 days", interval: "1h", limit: 168, every: 48 },
  month: { name: "30 days", interval: "4h", limit: 180, every: 7 * 24 },
  year: { name: "1 year", interval: "1d", limit: 365, every: 91 * 24 },
};

// One coin: its live price, its chart, and below it the forecast.
export default function Market({ coin, rate, forecasts, rupees, currency, show, amount, setAmount }) {
  const [view, setView] = useState("day");
  const { name, interval, limit } = VIEWS[view];
  const history = useData(() => getHistory(coin.code, interval, limit), {
    seconds: 60,
    key: coin.code + view,
  });

  let change = rate.change; // in one day
  if (view !== "day" && history.data) change = 100 * (rate.price / history.data[0].price - 1);

  const inRupees = currency === "INR";
  const perDollar = inRupees ? rupees : 1;
  const coins = amount / perDollar / rate.price; // how many coins the user's money buys

  // Show the live price in the browser tab too.
  useEffect(() => {
    document.title = `${show(rate.price)} ${coin.name}`;
  });

  return (
    <main className="flex flex-col">
      <section className="flex grow flex-col bg-coin px-5 pt-5 transition-colors duration-300 lg:px-10 lg:pt-7">
        <Top
          name={coin.name}
          big={
            <span key={rate.price} className="animate-tick">
              {show(rate.price)}
            </span>
          }
          words={
            <>
              <Change value={change} /> in {name}
            </>
          }
        >
          <Switch
            label="Time"
            options={Object.keys(VIEWS).map((key) => [key, VIEWS[key].name])}
            value={view}
            onChange={setView}
          />
        </Top>

        {history.data ? (
          <PriceChart
            view={view}
            history={history.data}
            price={rate.price}
            forecast={forecasts.data?.[coin.code]}
            show={show}
            label={`${coin.name}, ${name}`}
          />
        ) : (
          <p className="grid min-h-68 grow place-items-center">
            {history.failed ? "Can't load past prices right now" : "Loading past prices"}
          </p>
        )}

        <Facts
          facts={[
            ["Traded in 1 day", bigMoney(rate.volume * perDollar, currency)],
            inRupees
              ? ["Price in dollars", money(rate.price, "USD")]
              : ["Price in rupees", money(rate.price * rupees, "INR")],
            ["One dollar", money(rupees, "INR")],
            [
              <>
                <Amount value={amount} onChange={setAmount} currency={currency} /> buys
              </>,
              `${coins.toPrecision(4)} ${coin.code}`,
            ],
          ]}
        />
      </section>

      <Forecast coin={coin} forecasts={forecasts} amount={amount} setAmount={setAmount} currency={currency} />
    </main>
  );
}

const HOUR = 60 * 60 * 1000; // in milliseconds

// Turns Binance's history and our forecast into what Chart needs: hours from now, and values.
function PriceChart({ view, history, price, forecast, show, label }) {
  const now = Date.now();
  const date = (hour) => now + hour * HOUR; // -3 -> the moment 3 hours ago
  const past = history
    .filter((step) => step.time < now) // the last step is still going on
    .map((step) => ({ ...step, hour: (step.time - now) / HOUR }));
  const first = past[0];
  const highest = past.reduce((a, b) => (b.high > a.high ? b : a));
  const lowest = past.reduce((a, b) => (b.low < a.low ? b : a));

  const ranges = [];
  const notes = [
    { hour: highest.hour, value: highest.high, text: show(highest.high) },
    { hour: lowest.hour, value: lowest.low, text: show(lowest.low), below: true },
  ];

  const { every } = VIEWS[view];
  const ticks = [[0, "now"]];
  for (let hour = -every; hour > first.hour - 1; hour -= every) {
    const text = { day: `${-hour} h ago`, year: month(date(hour)) }[view] ?? day(date(hour));
    ticks.push([Math.max(hour, first.hour), text]);
  }

  if (forecast && view === "day") {
    const before = forecast.forecast_before;
    ranges.push({ hour: first.hour, value: first.price, percent: before });
    notes.push({ hour: -3, value: first.price * (1 + before / 100), text: "yesterday's forecast" });
    notes.push({ hour: 23, value: price, text: "next 24 hours" });
    ticks.push([12, "in 12 h"]);
  }
  if (forecast && (view === "day" || view === "week")) {
    ranges.push({ hour: 0, value: price, percent: forecast.forecast });
  }

  return (
    <Chart
      points={[...past.map((step) => [step.hour, step.price]), [0, price]]} // it ends at the live price
      ranges={ranges}
      notes={notes}
      ticks={ticks}
      show={show}
      time={(hour) => (view === "year" ? day(date(hour)) : `${day(date(hour))}, ${clock(date(hour))}`)}
      label={label}
    />
  );
}
