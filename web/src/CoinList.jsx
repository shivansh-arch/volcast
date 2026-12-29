import { getForecast } from "./api";
import { COINS } from "./coins";
import { percent, shortDate, signed } from "./format";
import { useData } from "./hooks";

const ROW =
  "grid w-full grid-cols-[24px_1fr_auto_52px_58px] items-center gap-1.5 px-2 lg:grid-cols-[24px_1fr_auto_64px_68px] lg:gap-3 lg:px-3";

// Every coin on the chosen date: its price, how far it moved that day, and the day after.
// For today, the day after is still to come, so there we show the forecast.
// Click a coin to see it on the chart.
//   end        the moment the chosen day ends
//   forecast   the chosen coin's forecast, from useData. It comes first, so the others wait for it.
export default function CoinList({ rates, live, end, forecast, chosen, onChoose, show }) {
  return (
    <>
      <p className={`${ROW} pb-1 text-right text-sm text-quiet`}>
        <span className="col-span-2 text-left">Coin</span>
        <span>Price</span>
        <span>{live ? "24 h" : shortDate(end - 1)}</span>
        <span>{live ? "Forecast" : shortDate(end)}</span>
      </p>
      <ul>
        {COINS.map((coin) => {
          const rate = rates[coin.code];
          return (
            <li key={coin.code}>
              <button
                aria-pressed={coin === chosen}
                onClick={() => onChoose(coin.code)}
                className={`${ROW} h-12 cursor-pointer rounded-xl text-right text-base tabular-nums hover:bg-soft aria-pressed:bg-soft aria-pressed:font-semibold lg:h-10`}
              >
                <img src={`/coins/${coin.code}.svg`} alt="" className="size-6" />
                <span className="text-left">{coin.name}</span>
                <span>{rate && show(rate.price)}</span>
                <span className="text-quiet">{rate && signed(rate.change)}</span>
                {live ? (
                  <span className="h-7 rounded-full bg-forecast/50 text-center leading-7">
                    {forecast.data !== undefined && (
                      <LiveForecast
                        code={coin.code}
                        known={coin === chosen && !forecast.old ? forecast.data : undefined}
                      />
                    )}
                  </span>
                ) : (
                  <span>{rate?.next !== undefined && signed(rate.next)}</span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

// Each coin asks our server for its own forecast, so the numbers appear one by one.
// `known` is the number that the page already shows for the chosen coin. Then we show the same one.
function LiveForecast({ code, known }) {
  const own = useData(() => getForecast(code, Date.now()), code, 60);
  const forecast = known ?? own.data;
  return forecast && `±${percent(forecast)}`;
}
