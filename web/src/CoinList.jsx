import { getHistory } from "./api";
import { COINS } from "./coins";
import { useData } from "./hooks";
import { Change, Line } from "./parts";

const getLastDays = () => Promise.all(COINS.map((coin) => getHistory(coin.code, "1h", 24)));

// The live rates, one row per coin. A click opens that coin.
// On a phone the rows become cards that you can swipe.
export default function CoinList({ rates, chosen, onChoose, show }) {
  const { data: lastDays } = useData(getLastDays, { seconds: 300 });

  return (
    <ul className="relative flex overflow-auto lg:grow lg:flex-col">
      {COINS.map((coin, i) => {
        const { price, change } = rates[coin.code];
        const color = coin === chosen ? "" : change >= 0 ? "text-green-700" : "text-red-700";
        return (
          <li key={coin.code} className="flex-none lg:grow">
            <button
              type="button"
              aria-pressed={coin === chosen}
              onClick={() => onChoose(coin.code)}
              style={{ "--coin": coin.color }}
              className="grid h-full w-44 cursor-pointer grid-cols-[40px_1fr] items-center gap-x-3 px-5 py-2.5 text-left leading-tight lg:py-1 hover:bg-black/5 aria-pressed:bg-coin lg:w-full lg:grid-cols-[60px_1fr_auto] lg:px-6"
            >
              <SmallChart history={lastDays?.[i]} />
              <span className="font-semibold">
                {coin.name}
                <span className="block font-normal max-lg:hidden">{coin.code}</span>
              </span>
              <span className="max-lg:col-start-2 lg:text-right">
                <b key={price} className="block animate-tick tabular-nums">
                  {show(price)}
                </b>
                <span className={color}>
                  <Change value={change} />
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// The last 24 hours as a small line, on the coin's own colour.
function SmallChart({ history }) {
  const points = history?.map(({ price }, i) => [i, price]) ?? [
    [0, 0],
    [1, 0],
  ];
  const prices = points.map(([, price]) => price);
  const top = Math.max(...prices);
  const height = top - Math.min(...prices) || 1;
  return (
    <svg
      viewBox={`0 ${-top} ${points.length - 1} ${height}`}
      preserveAspectRatio="none"
      className="h-10 w-full overflow-visible border-y-8 border-coin bg-coin max-lg:row-span-2"
      aria-hidden="true"
    >
      <Line points={points} />
    </svg>
  );
}
