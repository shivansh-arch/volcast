// A date is text like "2026-12-29", in the user's own time zone. Date inputs use that format too.
// A time is a number: milliseconds since 1970, like Date.now().

export const DAY = 24 * 60 * 60 * 1000;

export const toDate = (time) => new Date(time).toLocaleDateString("sv"); // Sweden writes 2026-12-29
export const midnight = (date) => new Date(`${date}T00:00`).getTime(); // when that date begins

export function addDays(date, days) {
  const start = new Date(`${date}T00:00`);
  return toDate(start.setDate(start.getDate() + days));
}
