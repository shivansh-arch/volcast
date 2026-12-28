import { useEffect, useRef } from "react";

import { addDays, midnight } from "./dates";
import { longDate } from "./format";

const FIRST_DATE = "2021-01-01"; // Binance has prices for all ten coins from here on

// The date, with an arrow to the day before and one to the day after.
export default function DatePicker({ date, today, onPick }) {
  const box = useRef();
  useEffect(() => {
    box.current.value = date;
  }, [date]);

  // While you type a year, the box holds dates like 0202-12-29 for a moment. Skip those.
  function pick() {
    if (box.current.value && box.current.validity.valid) onPick(box.current.value);
  }

  return (
    <div className="flex items-center">
      {/* The browser's own date box lies on top, invisible. We only show its value in a nicer way.
          While it is selected, the line below the date gets thicker. */}
      <label className="relative mr-2 border-b-2 text-3xl font-semibold has-focus-visible:shadow-[0_3px]">
        {longDate(midnight(date))}
        <input
          ref={box}
          type="date"
          aria-label="Date"
          min={FIRST_DATE}
          max={today}
          onChange={pick}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </label>
      <Arrow label="Day before" off={date <= FIRST_DATE} onClick={() => onPick(addDays(date, -1))}>
        ‹
      </Arrow>
      <Arrow label="Day after" off={date >= today} onClick={() => onPick(addDays(date, 1))}>
        ›
      </Arrow>
      {date !== today && (
        <button className="cursor-pointer p-2 underline underline-offset-4" onClick={() => onPick(today)}>
          Today
        </button>
      )}
    </div>
  );
}

function Arrow({ label, off, onClick, children }) {
  return (
    <button
      aria-label={label}
      disabled={off}
      onClick={onClick}
      className="size-11 cursor-pointer text-3xl leading-none disabled:cursor-default disabled:opacity-20"
    >
      {children}
    </button>
  );
}
