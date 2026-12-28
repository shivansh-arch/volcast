// Every request the app makes:
//   Binance       live and past prices. Free, no account needed.
//   Frankfurter   how many rupees one dollar costs. Free, updated once a day.
//   /api          our own Python server, which runs the model.

import { COINS } from "./coins";

const BINANCE = "https://data-api.binance.vision/api/v3";

async function getJson(url) {
  const answer = await fetch(url);
  if (!answer.ok) throw new Error(`${url} answered ${answer.status}`);
  return answer.json();
}

// Live rates in dollars: { BTC: { price, change, volume }, ETH: ... }
export async function getRates() {
  const pairs = JSON.stringify(COINS.map((coin) => coin.code + "USDT"));
  const rows = await getJson(`${BINANCE}/ticker/24hr?type=MINI&symbols=${encodeURIComponent(pairs)}`);
  const rates = {};
  for (const row of rows) {
    rates[row.symbol.replace("USDT", "")] = {
      price: Number(row.lastPrice),
      change: 100 * (row.lastPrice / row.openPrice - 1), // in the last 24 hours, in percent
      volume: Number(row.quoteVolume), // traded in the last 24 hours, in dollars
    };
  }
  return rates;
}

// Past prices in dollars, oldest first: [{ time, high, low, price }, ...]
export async function getHistory(code, interval, limit) {
  const rows = await getJson(`${BINANCE}/klines?symbol=${code}USDT&interval=${interval}&limit=${limit}`);
  return rows.map((row) => ({
    time: row[6], // when this step closed
    high: Number(row[2]),
    low: Number(row[3]),
    price: Number(row[4]), // the price at that moment
  }));
}

export async function getRupeesPerDollar() {
  try {
    const answer = await getJson("https://api.frankfurter.dev/v1/latest?base=USD&symbols=INR");
    return answer.rates.INR;
  } catch {
    return 93.5; // the rate on 28 December 2026. It moves slowly, so an old one is better than none.
  }
}

export const getForecasts = () => getJson("/api/forecasts");
export const getTrackRecord = () => getJson("/track-record.json");
