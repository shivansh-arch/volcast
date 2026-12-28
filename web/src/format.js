// Numbers and dates as text.

// 4552515 -> "₹45,52,515", 0.0471 -> "$0.0471". Small prices get more decimals.
// digits: 3 keeps only three of them, "₹45,50,000". A forecast is not exact, so it shouldn't look exact.
export function money(value, currency, digits = 15) {
  value = Number(value.toPrecision(digits));
  const decimals = value >= 1000 ? 0 : value >= 1 ? 2 : 4;
  return value.toLocaleString(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export const percent = (value) => `${Math.abs(value).toFixed(1)}%`;
export const signed = (value) => (value < 0 ? "−" : "+") + percent(value);

const text = (time, options) => new Date(time).toLocaleString("en-GB", options);

export const shortDate = (time) => text(time, { day: "numeric", month: "short" });
export const longDate = (time) => text(time, { day: "numeric", month: "short", year: "numeric" });
export const clock = (time) => text(time, { hour: "numeric", minute: "2-digit", hour12: true });
