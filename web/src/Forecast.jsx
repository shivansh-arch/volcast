import { getForecasts, getLine, getLiveRates, getPastForecast, getPastRates, getRupees } from "./api";
import Chart from "./Chart";
import CoinList from "./CoinList";
import { COINS } from "./coins";
import Column from "./Column";
import { addDays, DAY, midnight, toDate } from "./dates";
import DatePicker from "./DatePicker";
import { money, signed } from "./format";
import { useData, useSaved } from "./hooks";
import NextDay from "./NextDay";

// The main page. The user picks a date and a coin, and everything else follows from those two.
//   picked     a past date, or null for today
//   currency   "INR" or "USD"
export default function Forecast({ picked, onPick, currency }) {
  const [code, setCode] = useSaved("coin", "BTC");
  const coin = COINS.find((c) => c.code === code);

  const today = toDate(Date.now());
  const live = picked === null;
  const date = picked ?? today;

  // We show the 24 hours before this moment and the 24 hours after it.
  // A past day ends at midnight. Today "ends" right now.
  const getEnd = () => (live ? Date.now() : midnight(addDays(date, 1)));
  const end = getEnd();

  function choose(newCode) {
    setCode(newCode);
    window.scrollTo({ top: 0, behavior: "smooth" }); // on a phone the list is below the chart
  }

  const rates = useData(() => (live ? getLiveRates() : getPastRates(date)), date, live ? 5 : 60);
  const rupees = useData(() => getRupees(date), date);
  const line = useData(() => getLine(code, getEnd()), code + date, 60);
  // For today, one request brings every coin's forecast. For a past date we ask only for the chosen coin.
  const forecasts = useData(
    () => (live ? getForecasts() : getPastForecast(code, end)),
    live ? "today" : code + date,
    live && 60,
  );

  const shownCurrency = rupees.data ? currency : "USD"; // no rupee rate? Then show dollars
  const perDollar = shownCurrency === "INR" ? rupees.data : 1;
  const show = (dollars, digits) => money(dollars * perDollar, shownCurrency, digits);

  const ready = rates.data && (rupees.data || rupees.failed);
  const rate = ready && rates.data[code];
  const old = rates.old || rupees.old; // true while the numbers still belong to the previous date
  const fade = old ? "opacity-30" : "";
  const points = old || line.old ? undefined : line.data;
  const forecast = forecasts.old ? undefined : forecasts.data?.[code]; // undefined while we wait for it

  return (
    <div className="lg:grid lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[460px_1fr] lg:grid-rows-[auto_1fr]">
      <div className="px-5 py-4 lg:px-8 lg:pt-6">
        <DatePicker date={date} today={today} onPick={(next) => onPick(next === today ? null : next)} />
      </div>

      {/* Left half: the chosen day. Right half, on a warm background: the next day. */}
      <main className="flex flex-col border-line bg-linear-to-r from-white from-50% to-next to-50% lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:border-l">
        {ready ? (
          <div className={`grid grid-cols-2 pt-4 lg:pt-8 ${fade}`}>
            <div className="pr-2 pl-5 lg:pl-10">
              <Column
                title={
                  <>
                    <img src={`/coins/${code}.svg`} alt="" className="size-6" /> {coin.name}
                  </>
                }
                big={show(rate.price)}
              >
                {rates.failed && "Can't reach Binance. This price is old. "}
                {signed(rate.change)} {live ? "in 24 hours" : "that day"}
                <br />
                High {show(rate.high)}
                <br />
                Low {show(rate.low)}
              </Column>
            </div>
            <div className="pr-3 pl-4 lg:pl-8">
              <NextDay
                forecast={forecast}
                failed={forecasts.failed}
                coin={coin}
                rate={rate}
                live={live}
                end={end}
                show={show}
              />
            </div>
          </div>
        ) : (
          <p className="px-5 pt-4 lg:px-10 lg:pt-8">
            {rates.failed ? "Can't reach Binance for prices. Trying again." : "Getting prices"}
          </p>
        )}
        <div className="h-60 lg:h-auto lg:grow">
          {ready && points && (
            <Chart
              line={live ? [...points, [end, rate.price]] : points}
              end={end}
              live={live}
              price={rate.price}
              forecast={forecast}
              show={show}
              label={`The price of ${coin.name} on that day and the next`}
            />
          )}
        </div>
      </main>

      <aside className="flex flex-col justify-between px-3 pt-4 pb-5 lg:col-start-1 lg:row-start-2 lg:px-5 lg:pt-1">
        <div className={fade}>
          <CoinList
            rates={ready ? rates.data : {}}
            live={live}
            end={end}
            forecasts={live && !forecasts.old ? forecasts.data : undefined}
            chosen={coin}
            onChoose={choose}
            show={show}
          />
        </div>
        <p className="px-2 pt-5 text-sm text-quiet lg:px-3">
          Since 2021, the price ended inside the forecast on about 3 days out of 4. Prices from Binance. Not
          trading advice.{" "}
          <a href="https://github.com/shivansh-arch/volcast#readme" className="underline">
            How it works
          </a>
        </p>
      </aside>
    </div>
  );
}
