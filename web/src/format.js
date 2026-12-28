// Numbers and dates as text.

// 4552515 -> "₹45,52,515", 0.0471 -> "$0.0471". Small prices get more decimals.
export function money(value, currency, decimals = value >= 1000 ? 0 : value >= 1 ? 2 : 4) {
  return value.toLocaleString(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

// 92660000000 -> "₹9,266 crore", 991000000 -> "$991 million"
export function bigMoney(value, currency) {
  return currency === "INR"
    ? `${money(value / 1e7, "INR", 0)} crore`
    : `${money(value / 1e6, "USD", 0)} million`;
}

export const percent = (value) => `${value.toFixed(1)}%`;

// Keeps two digits: 1341 -> 1300. A forecast is not exact, so it shouldn't look exact.
export const roughly = (value) => Number(value.toPrecision(2));

const text = (date, options) => new Date(date).toLocaleString("en-GB", options);

export const clock = (date) => text(date, { hour: "numeric", minute: "2-digit", hour12: true });
export const day = (date) => text(date, { day: "numeric", month: "short" });
export const month = (date) => text(date, { month: "short", year: "numeric" });

// The test days begin at midnight UTC, which is 5:30 am in India.
export const utcDay = (date) =>
  text(date, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
