import { COINS } from "./coins";
import { signed } from "./format";

// Every coin's price on the chosen date. Click one to see it on the chart.
export default function CoinList({ rates, chosen, onChoose, show }) {
  return (
    <ul>
      {COINS.map((coin) => (
        <li key={coin.code}>
          <button
            aria-pressed={coin === chosen}
            onClick={() => onChoose(coin.code)}
            className="grid w-full cursor-pointer grid-cols-[1fr_auto_4.5rem] py-2.5 lg:py-1.5 text-left text-quiet hover:text-ink aria-pressed:font-semibold aria-pressed:text-ink"
          >
            <span>{coin.name}</span>
            <span className="text-right tabular-nums">{show(rates[coin.code].price)}</span>
            <span className="text-right tabular-nums">{signed(rates[coin.code].change)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
