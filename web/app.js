// Fills the page with the numbers in data.json, which src/volcast/export.py writes.
//
// data.json has one block per coin:
//   scores                RMSE of each method over all the test days
//   scores_without_jump   the same, without 19 to 22 August
//   days                  one entry per day, oldest first
//
// One day looks like { date, har, naive, week, real, inside, path }, all in percent:
//   har, naive, week      the three forecasts for that day
//   real                  the swing that really happened
//   inside                did the price end the day inside volcast's range?
//   path                  how far the price had moved since midnight, every 15 minutes
// The last entry is the newest forecast. It has no real, inside or path yet.

const data = await (await fetch("data.json")).json();
const NAMES = { BTC: "Bitcoin", ETH: "Ethereum" };

// What the page is showing. Every click changes one of these three, then redraws.
let coin = "BTC";
let day = data[coin].days.length - 1; // position in the list of days
let amount = 50000;

// ---------- Helpers ----------

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

const percent = (x) => x.toFixed(1) + "%";
const rupees = (x) => "₹" + Math.round(x).toLocaleString("en-IN");
const roughly = (x) => Number(x.toPrecision(2)); // 1640 -> 1600

function formatDate(date, options) {
  const text = new Date(date).toLocaleDateString("en-GB", { timeZone: "UTC", ...options });
  return text.replaceAll(" ", "\u00a0"); // no line break inside a date
}
const longDate = (date) => formatDate(date, { day: "numeric", month: "long", year: "numeric" });
const shortDate = (date) => formatDate(date, { day: "numeric", month: "short" });

// The charts do no scaling themselves. We draw in real units (x = hours or days,
// y = percent) and the SVG viewBox stretches that to fit. In SVG, y points down,
// so "up 2%" is drawn at y = -2. In a path, M means "start here", L "line to here".
const line = (points) => "M" + points.map(([x, y]) => `${x} ${y}`).join(" L");

// A day's price as points, starting from 0% at midnight.
const pricePoints = (path) => [[0, 0], ...path.map((moved, i) => [(i + 1) / 4, -moved])];

// ---------- Drawing ----------

// Everything that depends on the chosen day (or on the amount).
function drawDay() {
  const days = data[coin].days;
  const chosen = days[day];
  const before = days[day - 1];
  const move = roughly((amount * chosen.har) / 100);

  $("#date").textContent = longDate(chosen.date);
  $("#forecast").textContent = "±" + percent(chosen.har);
  $("#move").textContent = rupees(move);
  $("#status").textContent = statusText(chosen, before);
  $("#naive").textContent = percent(chosen.naive);
  $("#week").textContent = percent(chosen.week);
  $("#real").textContent = chosen.path ? percent(chosen.real) : "?";

  // The chart shows 12 hours of the day before and 24 hours of this day.
  // The widest forecast of all fills its height, so you can compare days.
  const top = Math.max(...days.map((d) => d.har));
  $("#cone").setAttribute("viewBox", `-12 ${-top} 36 ${2 * top}`);

  // The white range. Random moves add up with the square root of time, so it opens
  // quickly and then slower. That curve is a parabola, which is what Q draws.
  const f = chosen.har;
  $("#cone .white").setAttribute("d", `M0 0 Q0 ${-f / 2} 24 ${-f} V${f} Q0 ${f / 2} 0 0`);
  $("#line-chosen").setAttribute("d", line(pricePoints(chosen.path ?? [])));
  $("#line-before").setAttribute("d", before ? line(endAtMidnight(before.path)) : "");

  $("#high").textContent = rupees(amount + move);
  $("#low").textContent = rupees(amount - move);
  $("#high").style.top = `${50 - (50 * f) / top}%`;
  $("#low").style.top = `${50 + (50 * f) / top}%`;
  $("#no-prices").hidden = Boolean(chosen.path);
  $("#tick-before").textContent = before ? shortDate(before.date) : "";
  $("#tick-chosen").textContent = shortDate(chosen.date);

  $("#day").value = day;
  $("#day").ariaValueText = `${longDate(chosen.date)}, forecast ${percent(chosen.har)}`;
  for (const button of $$("button[data-date]")) {
    button.ariaPressed = findDay(button.dataset.date) === day;
  }
}

// Shift the day before 24 hours to the left, and measure it from where it ended.
function endAtMidnight(path) {
  const end = path.at(-1);
  return pricePoints(path).map(([x, y]) => [x - 24, (y + end) / (1 + end / 100)]);
}

function statusText(chosen, before) {
  if (!chosen.path) {
    const now = new Date().toISOString().slice(0, 10); // like "2026-12-28"
    const upTo = longDate(before.date);
    return chosen.date < now ? `Not live. Prices stop on ${upTo}.` : `Live. Uses prices up to ${upTo}.`;
  }
  const end = (amount * chosen.path.at(-1)) / 100;
  const direction = end < 0 ? "down" : "up";
  const where = chosen.inside ? "inside" : "outside";
  return `It ended ${rupees(roughly(Math.abs(end)))} ${direction}, ${where} the range.`;
}

// Everything that depends only on the coin.
function drawCoin() {
  const { days, scores, scores_without_jump } = data[coin];
  const last = days.length - 1;
  const tested = days.slice(0, last); // all but the newest, which has no prices yet
  const bySwing = [...tested].sort((a, b) => a.real - b.real);
  const calmest = bySwing[0];
  const wildest = bySwing.at(-1);

  document.body.dataset.coin = coin;
  for (const span of $$(".coin-name")) span.textContent = NAMES[coin];
  for (const button of $$("button[value]")) button.ariaPressed = button.value === coin;

  // The strip under the chart: x is the position in the list of days.
  $("#day").max = last;
  $("#strip").setAttribute("viewBox", `0 ${-wildest.real} ${last} ${wildest.real}`);
  $("#strip .white").setAttribute("d", line([[0, 0], ...days.map((d, i) => [i, -d.har]), [last, 0]]));
  $("#strip .black").setAttribute("d", line(tested.map((d, i) => [i, -d.real])));
  $("#peak").textContent = percent(wildest.real);
  $("#peak").style.left = `${(100 * days.indexOf(wildest)) / last}%`;
  $("#months").innerHTML = "";
  days.forEach((d, i) => {
    if (!d.date.endsWith("-01") || i === last) return;
    const label = document.createElement("span");
    label.className = "tick";
    label.textContent = formatDate(d.date, { month: "short" });
    label.style.left = `${(100 * i) / last}%`;
    $("#months").append(label);
  });

  // The score.
  $("#better").textContent = Math.round(100 * (1 - scores.har / scores.naive)) + "%";
  $("#days-tested").textContent = tested.length;
  $("#days-inside").textContent = tested.filter((d) => d.inside).length;
  for (const method of ["naive", "week", "har"]) {
    const bar = $("#bar-" + method);
    bar.textContent = scores[method];
    bar.style.width = `${(100 * scores[method]) / Math.max(...Object.values(scores))}%`;
  }
  $("#jump").textContent = percent(days[findDay("2026-08-19")].real);
  $("#calm-har").textContent = scores_without_jump.har;
  $("#calm-week").textContent = scores_without_jump.week;

  // How it works: the wildest and the calmest day, drawn at the same scale.
  const top = Math.max(...wildest.path);
  const bottom = Math.min(...wildest.path, ...calmest.path);
  $("#two-days").setAttribute("viewBox", `0 ${-top} 24 ${top - bottom}`);
  $("#line-wildest").setAttribute("d", line(pricePoints(wildest.path)));
  $("#line-calmest").setAttribute("d", line(pricePoints(calmest.path)));
  $("#wildest").textContent = percent(wildest.real);
  $("#calmest").textContent = percent(calmest.real);
}

// ---------- Clicks ----------

function findDay(date) {
  const days = data[coin].days;
  return date === "newest" ? days.length - 1 : days.findIndex((d) => d.date === date);
}

function showDay(newDay) {
  day = newDay;
  drawDay();
}

let playing = null; // the timer while Play is running

function stop() {
  clearInterval(playing);
  playing = null;
  $("#play").textContent = "Play all days";
}

$("#play").onclick = () => {
  if (playing) return stop();
  if (day === findDay("newest")) day = 0;
  $("#play").textContent = "Pause";
  playing = setInterval(() => {
    showDay(day + 1);
    if (day === findDay("newest")) stop();
  }, 120);
};

for (const button of $$("button[value]")) {
  button.onclick = () => {
    coin = button.value;
    drawCoin();
    drawDay();
  };
}

for (const link of $$("[data-date]")) {
  link.onclick = () => {
    stop();
    showDay(findDay(link.dataset.date));
  };
}

$("#day").oninput = () => {
  stop();
  showDay(Number($("#day").value));
};

$("#amount").oninput = () => {
  const digits = $("#amount").value.replace(/\D/g, ""); // "1,00,000" -> "100000"
  amount = Number(digits) || 50000;
  drawDay();
};
$("#amount").onchange = () => {
  $("#amount").value = amount.toLocaleString("en-IN"); // 100000 -> 1,00,000
};

drawCoin();
drawDay();
