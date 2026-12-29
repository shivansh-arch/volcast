import { useState } from "react";

import { DAY } from "./dates";
import { clock, percent, shortDate } from "./format";

// Two days in one picture. The left half is the chosen day, the right half is the next one.
// The black line is what happened. The orange shape is where volcast expected it to stay.
//   line       [[time, price], ...]
//   end        the moment in the middle, where the chosen day ends
//   live       true if that moment is now
//   price      the price at that moment
//   forecast   in percent. It is undefined while we wait for it, and null if there is none.
export default function Chart({ line, end, live, price, forecast, show, label }) {
  const [touched, setTouched] = useState(null); // the point under the mouse or finger

  // While we wait for the forecast, leave room for one of 3%. Then the line won't jump much.
  const reach = (price * (forecast === undefined ? 3 : (forecast ?? 0))) / 100;
  const high = price + reach;
  const low = price - reach;
  const prices = line.map((point) => point[1]);
  const top = Math.max(high, ...prices);
  const bottom = Math.min(low, ...prices);

  // Where a moment or a price sits in the picture, from 0 to 100.
  const x = (time) => 50 + (50 * (time - end)) / DAY;
  const y = (value) => (100 * (top - value)) / (top - bottom);

  // Random steps add up with the square root of time, so the shape opens fast and then slower.
  // That curve is a parabola. In an svg path, M is "start here", Q draws a parabola, and V goes
  // straight up or down.
  const middle = (value) => (y(price) + y(value)) / 2;
  const shape = `M50 ${y(price)} Q50 ${middle(high)} 100 ${y(high)} V${y(low)} Q50 ${middle(low)} 50 ${y(price)}`;

  function touch(event) {
    const box = event.currentTarget.getBoundingClientRect();
    const place = (100 * (event.clientX - box.left)) / box.width;
    setTouched(line.findLast((point) => x(point[0]) <= place) ?? line[0]);
  }

  const when = (time) => (live ? `${shortDate(time)}, ${clock(time)}` : shortDate(time));

  return (
    <figure className="flex h-full flex-col">
      <div
        className="relative mt-10 mb-8 grow touch-pan-y"
        onPointerMove={touch}
        onPointerLeave={() => setTouched(null)}
      >
        <svg
          role="img"
          aria-label={label}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute size-full overflow-visible"
        >
          {forecast && <path d={shape} className="fill-forecast motion-safe:animate-open" />}
          <polyline
            points={line.map(([time, value]) => `${x(time)},${y(value)}`).join(" ")}
            className="fill-none stroke-ink stroke-[2.5]"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* On a past date the real line runs here, and these labels would be in its way. */}
        {live && forecast && (
          <div className="text-[15px] font-semibold *:absolute *:right-3 lg:*:right-6">
            <span className="-translate-y-full" style={{ top: `${y(high)}%` }}>
              +{percent(forecast)}
            </span>
            <span style={{ top: `${y(low)}%` }}>−{percent(forecast)}</span>
          </div>
        )}

        {live && (
          <span
            className="absolute left-1/2 size-3 -translate-1/2 rounded-full border-2 border-white bg-ink"
            style={{ top: `${y(price)}%` }}
          />
        )}

        {touched && (
          <div
            className="pointer-events-none absolute -inset-y-3 border-l"
            style={{ left: `${x(touched[0])}%` }}
          >
            <p
              className="absolute bottom-full rounded-md bg-ink px-2 py-1 text-sm whitespace-nowrap text-white"
              style={{ transform: `translateX(${-x(touched[0])}%)` }}
            >
              {show(touched[1])}, {shortDate(touched[0])}, {clock(touched[0])}
            </p>
          </div>
        )}
      </div>

      <figcaption className="grid grid-cols-2 pb-3 text-sm text-quiet lg:pb-6">
        <span className="pl-5 lg:pl-10">{when(end - DAY)}</span>
        <span className="flex justify-between pr-3 pl-4 lg:pr-6 lg:pl-8">
          <span>{live ? "Now" : when(end)}</span>
          <span>{when(end + DAY)}</span>
        </span>
      </figcaption>
    </figure>
  );
}
