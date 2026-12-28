import { FORECAST_COINS } from "./coins";
import { money, percent, roughly } from "./format";
import { useSaved } from "./hooks";
import { Amount, Panel } from "./parts";

// What the next 24 hours could do to your money.
export default function Forecast({ coin, forecasts, amount, setAmount, currency }) {
  const [risk, setRisk] = useSaved("risk", 2); // how much you accept to lose in a day, in percent

  if (!FORECAST_COINS.includes(coin.code)) {
    return (
      <Panel>
        <p className="lg:col-span-3">
          No forecast for {coin.name} yet. The model has only learned Bitcoin and Ethereum.
        </p>
      </Panel>
    );
  }
  if (!forecasts.data) {
    return (
      <Panel>
        <p className="lg:col-span-3">
          {forecasts.failed
            ? "Can't get the forecast right now. Trying again every minute."
            : "Making the forecast from the last 31 days of prices"}
        </p>
      </Panel>
    );
  }

  const { forecast, usual } = forecasts.data[coin.code]; // both in percent
  let mood = "About as usual";
  if (forecast < 0.85 * usual) mood = "Calmer than usual";
  if (forecast > 1.15 * usual) mood = "Wilder than usual";

  const move = money(roughly((amount * forecast) / 100), currency, 0);
  const loss = roughly((amount * risk) / 100);
  const fits = roughly(loss / (forecast / 100)); // the amount for which a usual move is exactly `loss`

  return (
    <Panel>
      <div>
        <h2>Forecast for the next 24 hours</h2>
        <p className="figure my-2 text-5xl xl:text-6xl">±{percent(forecast)}</p>
        <p>
          {mood}. An average day of the last 30 was ±{percent(usual)}.
        </p>
      </div>
      <div>
        <p>
          If you hold <Amount value={amount} onChange={setAmount} currency={currency} />
        </p>
        <p className={`figure my-2 ${move.length > 7 ? "text-4xl" : "text-5xl xl:text-6xl"}`}>±{move}</p>
        <p>is a usual move. Up or down? That part is a coin toss.</p>
      </div>
      <div>
        <label>
          Your daily loss limit: <b>{money(loss, currency, 0)}</b>
          <input
            type="range"
            min="0.5"
            max="10"
            step="0.5"
            value={risk}
            onChange={(event) => setRisk(Number(event.target.value))}
            className="slider my-2 block w-full"
          />
        </label>
        <p>
          Then hold <b>{money(fits, currency, 0)}</b> or less. About 1 day in 10 can still fall further.
        </p>
      </div>
    </Panel>
  );
}
