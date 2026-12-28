import Column from "./Column";
import { percent, signed } from "./format";

// The day after the chosen one: what volcast expected, and what really happened.
//   forecast   from useData. Its data is null if the model had seen too few days by then (under 200).
//   reason     why we don't even ask for a forecast, if that is so
//   price      the price when that day begins
//   real       how far the price moved, in percent, or nothing if we don't know (yet)
//   live       true if the user looks at today, so that day is still to come
//   over       true once that day has ended
export default function NextDay({ forecast, reason, price, real, live, over, show }) {
  if (forecast.data === null && !forecast.old) {
    reason = "No forecast. The model starts in June 2026.";
  }
  if (reason) {
    return (
      <Column title="Next day" big={real === undefined ? "" : signed(real)}>
        {reason}
      </Column>
    );
  }
  if (!forecast.data || forecast.old) {
    return (
      <Column title="Next day forecast" big="±">
        {forecast.failed ? "Can't get the forecast right now." : "Working it out"}
      </Column>
    );
  }

  let words = "";
  if (live) {
    const reach = (price * forecast.data) / 100;
    words = `Likely ${show(price - reach, 3)} to ${show(price + reach, 3)} by this time tomorrow.`;
  } else if (real !== undefined && !over) {
    words = `So far it is at ${signed(real)}.`;
  } else if (real !== undefined) {
    const inside = Math.abs(real) <= forecast.data;
    words = `It ended at ${signed(real)}, ${inside ? "inside" : "outside"} the forecast.`;
  }
  return (
    <Column title="Next day forecast" big={`±${percent(forecast.data)}`}>
      {words}
    </Column>
  );
}
