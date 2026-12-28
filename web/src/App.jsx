import { useState } from "react";

import { getForecast, getLine, getLiveRates, getPastRates, getRupees } from "./api";
import Chart from "./Chart";
import CoinList from "./CoinList";
import { COINS } from "./coins";
import Column from "./Column";
import CurrencySwitch from "./CurrencySwitch";
import { addDays, DAY, midnight, toDate } from "./dates";
import DatePicker from "./DatePicker";
import { money, signed } from "./format";
import { useData, useSaved } from "./hooks";
import NextDay from "./NextDay";

// The whole page. The user picks a date and a coin, and everything else follows from those two.
export default function App() {
  const [picked, setPicked] = useState(null); // a past date, or null for today
  const [code, setCode] = useSaved("coin", "BTC");
  const [currency, setCurrency] = useSaved("currency", "INR");

  const today = toDate(Date.now());
  const live = picked === null;
  const date = picked ?? today;
  const nextDate = addDays(date, 1);
  const coin = COINS.find((c) => c.code === code);

  // We show the 24 hours before this moment and the 24 hours after it.
  // A past day ends at midnight. Today "ends" right now.
  const getEnd = () => (live ? Date.now() : midnight(nextDate));

  function choose(newCode) {
    setCode(newCode);
    window.scrollTo({ top: 0, behavior: "smooth" }); // on a phone the list is below the chart
  }

  let reason; // why there is no forecast, if there isn't one
  if (!coin.forecastColor) {
    reason = "No forecast. The model only knows Bitcoin and Ethereum.";
  } else if (nextDate.startsWith("2026-11")) {
    reason = "No forecast. November 2026 is saved for testing the next model.";
  }

  const rates = useData(() => (live ? getLiveRates() : getPastRates(date)), date, live && 5);
  const rupees = useData(() => getRupees(date), date);
  const line = useData(() => getLine(code, getEnd()), code + date, 60);
  const forecast = useData(() => getForecast(code, getEnd()), reason ? null : code + date, live && 60);

  const shownCurrency = rupees.data ? currency : "USD";
  const perDollar = shownCurrency === "INR" ? rupees.data : 1;
  const show = (dollars, digits) => money(dollars * perDollar, shownCurrency, digits);

  const ready = rates.data && (rupees.data || rupees.failed);
  const old = rates.old || rupees.old; // true while the numbers still belong to the previous date
  const fade = old ? "opacity-30" : "";

  const end = getEnd();
  const rate = rates.data?.[code];
  const points = old || line.old ? undefined : line.data;
  const real = points && !live ? 100 * (points.at(-1)[1] / rate.price - 1) : undefined;

  return (
    <div className="font-sans text-[17px] leading-normal text-ink lg:grid lg:h-dvh lg:min-h-[660px] lg:grid-cols-[420px_1fr] lg:grid-rows-[auto_1fr]">
      <header className="px-5 pt-4 lg:pt-8 lg:pr-16 lg:pl-10">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold">volcast</h1>
          <CurrencySwitch value={shownCurrency} onChange={setCurrency} />
        </div>
        <div className="pt-3 pb-6 lg:pt-6">
          <DatePicker date={date} today={today} onPick={(next) => setPicked(next === today ? null : next)} />
        </div>
      </header>

      {!ready && (
        <p className="px-5 lg:col-start-2 lg:row-start-1 lg:pt-8">
          {rates.failed ? "Can't reach Binance for prices. Trying again." : "Getting prices"}
        </p>
      )}

      {ready && (
        <>
          <main className="flex flex-col lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-10">
            <div className={`grid grid-cols-2 px-5 lg:px-0 ${fade}`}>
              <Column title={coin.name} big={show(rate.price)}>
                {rates.failed && "Can't reach Binance. This price is old. "}
                {signed(rate.change)} {live ? "in 24 hours" : "that day"}
                <br />
                High {show(rate.high)}
                <br />
                Low {show(rate.low)}
              </Column>
              <NextDay
                forecast={forecast}
                reason={reason}
                price={rate.price}
                real={real}
                live={live}
                over={Date.now() > end + DAY}
                show={show}
              />
            </div>
            <div className="mt-10 mb-8 h-64 lg:mb-12 lg:grow">
              {points && (
                <Chart
                  line={live ? [...points, [end, rate.price]] : points}
                  end={end}
                  price={rate.price}
                  forecast={forecast.old ? undefined : forecast.data}
                  waiting={!reason && (forecast.old || forecast.data === undefined)}
                  color={coin.forecastColor}
                  show={show}
                  label={`The price of ${coin.name} on that day and the next`}
                />
              )}
            </div>
          </main>

          <aside className="flex flex-col justify-between px-5 pb-6 lg:col-start-1 lg:row-start-2 lg:pr-16 lg:pl-10">
            <div className={fade}>
              <CoinList rates={rates.data} chosen={coin} onChoose={choose} show={show} />
            </div>
            <p className="pt-6 text-[15px] text-quiet">
              In a test on 135 days, the price ended inside the forecast on about 8 days out of 10. Prices
              from Binance. Not trading advice.
            </p>
          </aside>
        </>
      )}
    </div>
  );
}
