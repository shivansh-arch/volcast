// Every request the page makes:
//   Binance       prices, live or from the past. Free, no account needed.
//   Frankfurter   how many rupees one dollar cost on a date. Free.
//   /api          our own Python server, which runs the model and keeps the diary.

import { COINS } from "./coins";
import { DAY, midnight } from "./dates";

const BINANCE = "https://data-api.binance.vision/api/v3";

async function getJson(url) {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${url} answered ${answer.status}`);
  return answer.json();
}

const rate = (open, high, low, price) => ({
  price: Number(price),
  high: Number(high),
  low: Number(low),
  change: 100 * (price / open - 1), // in percent
});

// The last 24 hours of every coin, in dollars: { BTC: { price, high, low, change }, ETH: ... }
export async function getLiveRates() {
  const pairs = JSON.stringify(COINS.map((coin) => coin.code + "USDT"));
  const rows = await getJson(`${BINANCE}/ticker/24hr?type=MINI&symbols=${encodeURIComponent(pairs)}`);
  const rates = {};
  for (const row of rows) {
    rates[row.symbol.replace("USDT", "")] = rate(row.openPrice, row.highPrice, row.lowPrice, row.lastPrice);
  }
  return rates;
}

// The same for a day in the past, from midnight to midnight. Here `next` is how far the price
// moved on the day after it.
export async function getPastRates(date) {
  // Binance's days follow London time, so tell it how far ahead we are: "5:30" in India.
  const minutes = -new Date(midnight(date)).getTimezoneOffset();
  const zone = `${Math.trunc(minutes / 60)}:${String(Math.abs(minutes % 60)).padStart(2, "0")}`;

  const rates = {};
  await Promise.all(
    COINS.map(async ({ code }) => {
      const days = `interval=1d&timeZone=${zone}&startTime=${midnight(date)}&limit=2`;
      const [day, dayAfter] = await getJson(`${BINANCE}/klines?symbol=${code}USDT&${days}`);
      const [, open, high, low, close] = day;
      rates[code] = rate(open, high, low, close);
      if (dayAfter) rates[code].next = 100 * (dayAfter[4] / close - 1);
    }),
  );
  return rates;
}

// The price every 15 minutes, in the 24 hours before `end` and the 24 hours after it:
// [[time, price], ...]
export async function getLine(code, end) {
  const days = `interval=15m&startTime=${end - DAY}&endTime=${end + DAY - 1}`;
  const rows = await getJson(`${BINANCE}/klines?symbol=${code}USDT&${days}`);
  return rows.map((row) => [Math.min(row[6] + 1, Date.now()), Number(row[4])]); // when it closed, and at what price
}

export async function getRupees(date) {
  const answer = await getJson(`https://api.frankfurter.dev/v1/${date}?base=USD&symbols=INR`);
  return answer.rates.INR;
}

// How far the model thinks the price could move in the 24 hours after `end`, in percent.
export async function getForecast(code, end) {
  const answer = await getJson(`/api/forecast/${code}?at=${new Date(end).toISOString()}`);
  return answer.forecast;
}

// The diary: every forecast the daily job wrote down, and how it ended.
export async function getDiary() {
  const rows = await getJson("/api/diary");
  return rows.map((row) => ({
    code: row.coin,
    start: Date.parse(row.for_day), // when that day began: midnight UTC, so 5:30 am in India
    forecast: Number(row.forecast),
    real: row.result ? Number(row.real_move) : undefined, // unknown until the day is over
    hit: row.result === "hit",
  }));
}
