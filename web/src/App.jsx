import { useState } from "react";

import { getForecasts, getRates, getRupeesPerDollar } from "./api";
import CoinList from "./CoinList";
import { COINS } from "./coins";
import { money, roughly } from "./format";
import { useData, useSaved } from "./hooks";
import Market from "./Market";
import { Switch } from "./parts";
import TrackRecord from "./TrackRecord";

// The whole screen. It remembers what the user chose, loads the live numbers,
// and hands both to the parts below.
export default function App() {
  const [page, setPage] = useState("market");
  const [code, setCode] = useSaved("coin", "BTC");
  const [currency, setCurrency] = useSaved("currency", "INR");
  const [amount, setAmount] = useSaved("amount", 50000); // the user's money, in that currency

  const rates = useData(getRates, { seconds: 3 });
  const rupees = useData(getRupeesPerDollar, { seconds: 3600 });
  const forecasts = useData(getForecasts, { seconds: 60 });

  const coin = COINS.find((c) => c.code === code) ?? COINS[0];
  const perDollar = currency === "INR" ? rupees.data : 1;
  const show = (dollars) => money(dollars * perDollar, currency); // every live price is in dollars first

  function changeCurrency(next) {
    if (next === currency) return;
    setAmount(roughly(next === "INR" ? amount * rupees.data : amount / rupees.data));
    setCurrency(next);
  }

  if (!rates.data || !rupees.data) {
    return (
      <p className="grid h-dvh place-items-center p-5 text-center font-sans text-xl">
        {rates.failed
          ? "Can't reach Binance for live prices. Trying again every 3 seconds."
          : "Getting live prices"}
      </p>
    );
  }

  return (
    <div
      style={{ "--coin": coin.color }}
      className="bg-white font-sans text-[17px] text-ink max-lg:pb-16 lg:grid lg:h-dvh lg:min-h-[690px] lg:grid-cols-[340px_1fr]"
    >
      <aside className="flex min-h-0 flex-col">
        <header className="flex items-center justify-between px-5 py-4 lg:px-6">
          <strong className="figure text-[26px]">volcast</strong>
          <Switch
            label="Currency"
            options={[
              ["INR", "₹"],
              ["USD", "$"],
            ]}
            value={currency}
            onChange={changeCurrency}
          />
        </header>
        <nav className="bg-white max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-10 max-lg:p-2 lg:px-6 lg:pb-3">
          <Switch
            label="Page"
            options={[
              ["market", "Market"],
              ["record", "Track record"],
            ]}
            value={page}
            onChange={setPage}
          />
        </nav>
        <CoinList rates={rates.data} chosen={coin} onChoose={setCode} show={show} />
        <p
          className={`px-5 py-2.5 text-[15px] lg:px-6 ${rates.failed ? "bg-ink text-white" : "max-lg:hidden"}`}
        >
          {rates.failed
            ? "Can't reach Binance. These prices are old."
            : "Live prices from Binance. Not trading advice."}
        </p>
      </aside>

      {page === "market" ? (
        <Market
          coin={coin}
          rate={rates.data[coin.code]}
          forecasts={forecasts}
          rupees={rupees.data}
          currency={currency}
          show={show}
          amount={amount}
          setAmount={setAmount}
        />
      ) : (
        <TrackRecord coin={coin} amount={amount} currency={currency} />
      )}
    </div>
  );
}
