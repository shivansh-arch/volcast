import { getDiary } from "./api";
import { COINS } from "./coins";
import { DAY } from "./dates";
import { clock, longDate, percent, shortDate, signed } from "./format";
import { useData } from "./hooks";
import Range from "./Range";

// Days in the diary begin at midnight UTC. This is that moment on the user's own clock.
const START = clock(Date.UTC(2026, 0, 1));

// What the diary says: every forecast volcast wrote down, and whether it was right.
// The daily job adds to the diary. This page only reads it.
export default function TrackRecord() {
  const diary = useData(getDiary, "diary", 600);
  const rows = diary.data ?? [];
  const marked = rows.filter((row) => row.real !== undefined);
  const hits = marked.filter((row) => row.hit);
  const days = [...new Set(rows.map((row) => row.start))].sort().reverse(); // the newest first

  return (
    <main className="mx-auto max-w-3xl px-5 py-8 lg:py-14">
      <h2 className="text-4xl leading-tight font-semibold tracking-tight lg:text-5xl">Track record</h2>
      <p className="mt-3 max-w-xl text-pretty text-quiet">
        Once a day, volcast writes down how far each coin could move. When the day is over, it checks what
        really happened. The forecast is never changed afterwards.
      </p>

      {marked.length > 0 && (
        <p className="mt-10">
          <strong className="block text-6xl font-semibold tracking-tight tabular-nums">
            {hits.length} of {marked.length}
          </strong>
          ended inside the forecast. In a test on past days, it was about 3 out of 4.
        </p>
      )}

      <div className="mt-10 mb-6 grid grid-cols-[90px_1fr] items-center gap-x-5 gap-y-2 sm:grid-cols-[90px_1fr_90px_1fr]">
        <Range forecast={3} real={1} widest={4} />
        <span>Hit: it ended inside</span>
        <Range forecast={3} real={4} widest={4} />
        <span>Miss: it ended outside</span>
      </div>

      {diary.failed && <p className="border-t border-line py-6">Can't read the diary right now.</p>}
      {diary.data && rows.length === 0 && (
        <p className="border-t border-line py-6">
          <strong className="font-semibold">The diary is still empty.</strong> The next daily run writes the
          first 10 forecasts, soon after {START}. You'll see how they did a day later. In a test on past days,
          about 3 out of 4 were hits.
        </p>
      )}
      {days.map((start, i) => (
        <Day key={start} start={start} rows={rows.filter((row) => row.start === start)} open={i < 2} />
      ))}

      <p className="border-t border-line pt-6 text-sm text-quiet">
        Each day here runs from {START} to {START}.
      </p>
    </main>
  );
}

// One day of the diary. Click it to open or close it.
function Day({ start, rows, open }) {
  const over = rows.every((row) => row.real !== undefined);
  const hits = rows.filter((row) => row.hit).length;
  const widest = Math.max(...rows.map((row) => Math.max(row.forecast, Math.abs(row.real ?? 0))));
  const end = start + DAY;

  let summary = `${hits} of ${rows.length} inside`;
  if (!over && Date.now() < end) summary = `Result on ${shortDate(end)}`;
  if (!over && Date.now() >= end) summary = "Not checked yet";

  return (
    <details open={open} className="group border-t border-line">
      <summary className="flex cursor-pointer items-center py-4">
        <span className="text-lg font-semibold">{longDate(start)}</span>
        <span className="ml-auto text-quiet">{summary}</span>
        <span className="ml-3 text-xl leading-none transition group-open:rotate-90">›</span>
      </summary>
      <ul className="pb-6">
        {rows.map((row) => (
          <li key={row.code} className="grid grid-cols-[102px_1fr_94px] items-center gap-2 py-1.5 sm:gap-6">
            <span className="flex items-center gap-2">
              <img src={`/coins/${row.code}.svg`} alt="" className="size-5" />
              {COINS.find((coin) => coin.code === row.code).name}
            </span>
            <Range forecast={row.forecast} real={row.real} widest={widest} />
            <span className="text-right text-base text-quiet tabular-nums">
              {row.real !== undefined && (
                <span className={row.hit ? "text-ink" : "font-bold text-ink"}>{signed(row.real)} </span>
              )}
              ±{percent(row.forecast)}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
