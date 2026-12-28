import { useState } from "react";

import { Line, Ticks } from "./parts";

// A black line, and the white ranges where volcast expected that line to stay.
//   points   [[hour, value], ...]                  hour 0 is now, or midnight on the Track record page
//   ranges   [{ hour, value, percent }, ...]       each opens at (hour, value) and lasts 24 hours
//   notes    [{ hour, value, text, below }, ...]   small texts on the chart
//   ticks    [[hour, text], ...]                   labels under the chart
//   show     value -> text, for example 4552515 -> "₹45,52,515"
//   time     hour -> text, for example -3.5 -> "28 Dec, 10:20 pm"
export default function Chart({ points, ranges, notes = [], ticks, show, time, label }) {
  const [pointer, setPointer] = useState(null); // the hour under the mouse or finger

  const values = [...points.map(([, value]) => value), ...ranges.map(upper), ...ranges.map(lower)];
  const top = Math.max(...values);
  const bottom = Math.min(...values);
  const start = points[0][0];
  const end = Math.max(points.at(-1)[0], ...ranges.map((range) => range.hour + 24));

  // Where an hour or a value sits in the box, from 0 to 100. For the texts on top of the drawing.
  const x = (hour) => (100 * (hour - start)) / (end - start);
  const y = (value) => (100 * (top - value)) / (top - bottom);

  function movePointer(event) {
    const box = event.currentTarget.getBoundingClientRect();
    setPointer(start + ((event.clientX - box.left) / box.width) * (end - start));
  }

  const newest = ranges.at(-1); // the others are older forecasts, so they are paler
  return (
    <div className="flex min-h-68 grow flex-col pt-10 pb-4">
      <figure
        className="relative mb-9 grow touch-pan-y"
        onPointerMove={movePointer}
        onPointerLeave={() => setPointer(null)}
      >
        {/* We draw in real units, hours and money. The viewBox stretches that to fill the box. */}
        <svg
          role="img"
          aria-label={label}
          viewBox={`${start} ${-top} ${end - start} ${top - bottom}`}
          preserveAspectRatio="none"
          className="absolute size-full overflow-visible"
        >
          {ranges.map((range) => (
            <path
              key={range.hour}
              d={rangePath(range)}
              className={range === newest ? "fill-white" : "fill-white/40"}
            />
          ))}
          <Line points={points} />
        </svg>

        {notes.map((note, i) => (
          <Note key={i} x={x(note.hour)} y={y(note.value)} below={note.below}>
            {note.text}
          </Note>
        ))}
        {newest && (
          <b>
            <Note x={100} y={y(upper(newest))}>
              {show(upper(newest))}
            </Note>
            <Note x={100} y={y(lower(newest))} below>
              {show(lower(newest))}
            </Note>
          </b>
        )}
        {pointer !== null && <Pointer {...{ pointer, points, newest, x, show, time }} />}
      </figure>
      <Ticks ticks={ticks.map(([hour, text]) => [x(hour), text])} />
    </div>
  );
}

const upper = ({ value, percent }) => value * (1 + percent / 100);
const lower = ({ value, percent }) => value * (1 - percent / 100);

// Random steps add up with the square root of time, so a range opens fast and then slower.
// That curve is a parabola. In an svg path, M is "start here", Q draws a parabola,
// V a vertical line, and every y has a minus sign because y points down.
function rangePath(range) {
  const { hour, value } = range;
  const [up, down] = [upper(range), lower(range)];
  return `M${hour} ${-value}
    Q${hour} ${-(value + up) / 2} ${hour + 24} ${-up}
    V${-down}
    Q${hour} ${-(value + down) / 2} ${hour} ${-value}`;
}

// A small text at (x, y). We move it left by x% of its own width, so it never sticks out:
// at the left edge it starts there, at the right edge it ends there.
function Note({ x, y, below, children }) {
  return (
    <span
      className="absolute py-1 text-[15px] leading-tight whitespace-nowrap tabular-nums"
      style={{ left: `${x}%`, top: `${y}%`, transform: `translate(${-x}%, ${below ? 0 : -100}%)` }}
    >
      {children}
    </span>
  );
}

// Follows the mouse: the price at that moment, or the likely range if that moment is still to come.
function Pointer({ pointer, points, newest, x, show, time }) {
  let [hour, value] = points.findLast(([h]) => h <= pointer) ?? points[0];
  let text = show(value);

  if (newest && pointer > points.at(-1)[0]) {
    const reach = newest.value * (newest.percent / 100) * Math.sqrt((pointer - newest.hour) / 24);
    hour = pointer;
    text = `${show(newest.value - reach)} to ${show(newest.value + reach)}`;
  }

  return (
    <div className="pointer-events-none absolute -top-8 bottom-0 border-l-2" style={{ left: `${x(hour)}%` }}>
      <p
        className="absolute bg-ink px-2.5 pt-1.5 pb-1 text-center text-[15px] leading-tight whitespace-nowrap text-white"
        style={{ transform: `translateX(${-x(hour)}%)` }}
      >
        <b>{text}</b>
        <br />
        {time(hour)}
      </p>
    </div>
  );
}
