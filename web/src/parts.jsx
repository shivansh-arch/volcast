// Small parts that more than one screen uses.

import { money, percent } from "./format";

// A row of joined buttons, where one is chosen. options: [[value, text], ...]
export function Switch({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex border-2 border-ink">
      {options.map(([option, text]) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className="grow cursor-pointer px-2 pt-2.5 pb-2 font-semibold not-first:border-l-2 not-first:border-ink aria-pressed:bg-ink aria-pressed:text-white lg:px-3 lg:pt-1.5 lg:pb-1"
        >
          {text}
        </button>
      ))}
    </div>
  );
}

// The top of a page: a name, a huge number with a few words next to it, and buttons on the right.
export function Top({ name, big, words, children }) {
  return (
    <div className="flex flex-col gap-y-1 lg:grid lg:grid-cols-[1fr_auto]">
      <h1 className="text-2xl font-semibold lg:text-3xl">{name}</h1>
      <p className="col-span-2 flex flex-wrap items-baseline gap-x-5 gap-y-2 text-lg font-semibold">
        <span className="figure text-[clamp(38px,min(6.4vw,11vh),100px)]">{big}</span>
        <span>{words}</span>
      </p>
      <div className="max-lg:mt-3 lg:col-start-2 lg:row-start-1">{children}</div>
    </div>
  );
}

// "▲ 1.2%" or "▼ 1.2%"
export function Change({ value }) {
  const up = value >= 0;
  return (
    <span className="whitespace-nowrap">
      <svg
        viewBox="0 0 10 8"
        className={`mr-1 inline h-[.55em] align-baseline ${up ? "" : "rotate-180"}`}
        aria-hidden="true"
      >
        <path d="M5 0 10 8H0Z" fill="currentColor" />
      </svg>
      <span className="sr-only">{up ? "up" : "down"}</span>
      {percent(Math.abs(value))}
    </span>
  );
}

// The text field for the user's money. It shows "₹50,000" and gives back 50000.
export function Amount({ value, onChange, currency }) {
  return (
    <input
      inputMode="numeric"
      aria-label="Your money"
      value={money(value, currency, 0)}
      onChange={(event) => onChange(Number(event.target.value.replace(/\D/g, "").slice(0, 8)))}
      className="field-sizing-content font-bold tabular-nums shadow-[0_2px]"
    />
  );
}

// A row of facts under a chart. facts: [[name, value], ...]
export function Facts({ facts }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3 border-t-2 py-3 leading-snug lg:grid-cols-4 lg:py-4">
      {facts.map(([name, value], i) => (
        <div key={i}>
          <dt>{name}</dt>
          <dd className="text-xl font-bold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

// The black band at the bottom, with up to three columns. A column is never narrower than
// the big number in it (min-content), so numbers can't run into each other.
export function Panel({ children }) {
  return (
    <section className="grid gap-x-10 gap-y-7 bg-ink px-5 py-6 text-white lg:grid-cols-[repeat(3,minmax(min-content,1fr))] lg:px-10 lg:py-7">
      {children}
    </section>
  );
}

// A black line through [[x, y], ...], inside an <svg>.
// In an svg y points down, so every y gets a minus sign.
export function Line({ points }) {
  return (
    <path
      d={`M${points.map(([x, y]) => `${x} ${-y}`).join("L")}`}
      className="fill-none stroke-ink stroke-2"
      strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
    />
  );
}

// The labels under a chart. ticks: [[x, text], ...], where x goes from 0 (left) to 100 (right).
export function Ticks({ ticks }) {
  return (
    <div className="relative h-6 text-[15px] leading-none whitespace-nowrap">
      {ticks.map(([x, text]) => (
        <span
          key={x}
          style={{ left: `${x}%` }}
          className={`absolute h-full pt-1.5 ${x === 100 ? "-translate-x-full border-r-2 pr-2" : "border-l-2 pl-2"}`}
        >
          {text}
        </span>
      ))}
    </div>
  );
}
