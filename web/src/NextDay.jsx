import Column from "./Column";
import { DAY } from "./dates";
import { percent, shortDate, signed } from "./format";

// The day after the chosen one: what volcast expected, and what really happened.
//   forecast   in percent. It is undefined while we wait for it, and null if the coin was too new:
//              the model needs 200 days.
//   failed     true if our server can't answer right now
//   rate       the coin's numbers from api.js. rate.next is how far the price moved the next day.
//   live       true if the user looks at today, so that day is still to come
//   end        the moment that day begins
export default function NextDay({ forecast, failed, coin, rate, live, end, show }) {
  const title = live ? "24-hour forecast" : `Forecast for ${shortDate(end)}`;

  if (forecast === null) {
    return (
      <Column title={shortDate(end)} big={rate.next === undefined ? "" : signed(rate.next)}>
        No forecast. {coin.name} was still too new.
      </Column>
    );
  }
  if (forecast === undefined) {
    return (
      <Column title={title} big="±">
        <span className="animate-late">
          {failed ? "Can't get the forecast right now." : "Working it out"}
        </span>
      </Column>
    );
  }

  let words = "";
  if (live) {
    const reach = (rate.price * forecast) / 100;
    words = `Likely ${show(rate.price - reach, 3)} to ${show(rate.price + reach, 3)} by this time tomorrow.`;
  } else if (rate.next !== undefined && Date.now() < end + DAY) {
    words = `So far it is at ${signed(rate.next)}.`;
  } else if (rate.next !== undefined) {
    const inside = Math.abs(rate.next) <= forecast;
    words = `It ended at ${signed(rate.next)}, ${inside ? "inside" : "outside"} the forecast.`;
  }
  return (
    <Column title={title} big={`±${percent(forecast)}`}>
      {words}
    </Column>
  );
}
