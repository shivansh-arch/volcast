import { useEffect, useState } from "react";

import { getTrackRecord } from "./api";
import Chart from "./Chart";
import { money, percent, utcDay } from "./format";
import { useData } from "./hooks";
import { Facts, Line, Panel, Ticks, Top } from "./parts";

// How the model did on 135 days that it had never seen.
export default function TrackRecord({ coin, amount, currency }) {
  const { data, failed } = useData(getTrackRecord);
  const record = data?.[coin.code];
  if (record)
    return <Replay key={coin.code} record={record} coin={coin} amount={amount} currency={currency} />;

  let text = failed ? "Can't load the track record right now" : "Loading the track record";
  if (data) text = `${coin.name} has no track record. The model has only learned Bitcoin and Ethereum.`;
  return <main className="grid place-items-center bg-coin px-5 py-20 text-center text-xl">{text}</main>;
}

function Replay({ record, coin, amount, currency }) {
  const { days, scores, scores_without_jump } = record;
  const last = days.length - 1;
  const [picked, setPicked] = useState(days.findIndex((d) => d.date === "2026-08-22")); // position in the list
  const [playing, setPlaying] = useState(false);

  // While playing, wait a moment and go to the next day.
  useEffect(() => {
    if (!playing) return;
    if (picked === last) return setPlaying(false);
    const timer = setTimeout(() => setPicked(picked + 1), 200);
    return () => clearTimeout(timer);
  }, [playing, picked]);

  function play() {
    if (picked === last) setPicked(0);
    setPlaying(!playing);
  }

  function pick(i) {
    setPlaying(false);
    setPicked(i);
  }

  const day = days[picked];
  const show = (value) => money(value, currency, 0);
  const points = [[0, amount], ...day.path.map((moved, i) => [(i + 1) / 4, amount * (1 + moved / 100)])];
  const ended = points.at(-1)[1];

  const inside = days.filter((d) => d.inside).length;
  const miss = days.reduce((a, b) => (b.real - b.har > a.real - a.har ? b : a)); // the biggest surprise

  return (
    <main className="flex flex-col">
      <section className="flex grow flex-col bg-coin px-5 pt-5 lg:px-10 lg:pt-7">
        <Top
          name={`${coin.name} on a past day`}
          big={utcDay(day.date)}
          words={`${show(amount)} became ${show(ended)}, ${day.inside ? "inside" : "outside"} the range`}
        >
          <div className="flex gap-3">
            <Button onClick={play}>{playing ? "Pause" : "Play"}</Button>
            <Button onClick={() => pick(days.indexOf(miss))}>Biggest miss</Button>
          </div>
        </Top>

        <Chart
          points={points}
          ranges={[{ hour: 0, value: amount, percent: day.har }]}
          ticks={[
            [0, "0:00 UTC"],
            [6, "6:00"],
            [12, "12:00"],
            [18, "18:00"],
          ]}
          show={show}
          time={(hour) => `${Math.floor(hour)}:${String((hour % 1) * 60).padStart(2, "0")} UTC`}
          label={`${coin.name}, ${utcDay(day.date)}`}
        />
        <Strip days={days} picked={picked} onPick={pick} />
        <Facts
          facts={[
            ["volcast said", `±${percent(day.har)}`],
            ["The day before", percent(day.naive)],
            ["7-day average", percent(day.week)],
            ["The real swing", percent(day.real)],
          ]}
        />
      </section>

      <Panel>
        <div>
          <p className="figure mb-2 text-5xl xl:text-6xl">{Math.round((100 * inside) / days.length)}%</p>
          <p>
            of the days ended inside the range ({inside} of {days.length}). The model had never seen these
            days.
          </p>
        </div>
        <div>
          <p className="figure mb-2 text-5xl xl:text-6xl">
            {Math.round(100 * (1 - scores.har / scores.naive))}%
          </p>
          <p>
            smaller error than guessing "same as the day before" (RMSE {scores.har} against {scores.naive}).
          </p>
        </div>
        <div>
          <h2 className="mb-2 text-xl font-semibold">Where it is weak</h2>
          <p>
            It can't see a jump coming: on {utcDay(miss.date)} it said {percent(miss.har)} and{" "}
            {percent(miss.real)} happened. Without that week, a 7-day average is about as good (
            {scores_without_jump.week} against {scores_without_jump.har}).
          </p>
        </div>
      </Panel>
    </main>
  );
}

function Button({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="cursor-pointer bg-ink px-4 pt-2.5 pb-2 font-semibold text-white lg:pt-2 lg:pb-1.5"
    >
      {children}
    </button>
  );
}

// All days in one strip: white is what volcast said, the black line is what happened.
// The slider on top of it picks a day.
function Strip({ days, picked, onPick }) {
  const last = days.length - 1;
  const top = Math.max(...days.map((d) => d.real));

  const months = []; // a label at every first day of a month
  days.forEach((d, i) => {
    if (d.date.endsWith("-01")) months.push([(100 * i) / last, utcDay(d.date).split(" ")[1]]);
  });

  return (
    <>
      <div className="relative h-20">
        <svg
          viewBox={`0 ${-top} ${last} ${top}`}
          preserveAspectRatio="none"
          className="absolute size-full overflow-visible"
          aria-hidden="true"
        >
          <path
            d={`M0 0L${days.map((d, i) => `${i} ${-d.har}`).join("L")}L${last} 0`}
            className="fill-white"
          />
          <Line points={days.map((d, i) => [i, d.real])} />
        </svg>
        {/* The handle is 28px wide. The slider sticks out 14px on both sides, so the middle
            of the handle is always exactly on the picked day. */}
        <input
          type="range"
          aria-label="Day"
          aria-valuetext={utcDay(days[picked].date)}
          max={last}
          value={picked}
          onChange={(event) => onPick(Number(event.target.value))}
          className="scrubber absolute inset-y-0 -left-3.5 w-[calc(100%+28px)]"
        />
      </div>
      <div className="mb-3">
        <Ticks ticks={months} />
      </div>
    </>
  );
}
