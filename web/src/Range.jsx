// One forecast and how it ended, on one line. The orange bar is the forecast: that far down to
// that far up. The black dot is how far the price really moved. A dot on the bar is a hit.
//   forecast, real   in percent. `real` is undefined until the day is over.
//   widest           the biggest number on any line of this day, so that all lines share one scale
export default function Range({ forecast, real, widest }) {
  const place = (value) => `${50 + (50 * value) / widest}%`;
  return (
    <div className="relative h-7">
      <div
        className="absolute inset-y-1 rounded-md bg-forecast"
        style={{ left: place(-forecast), right: place(-forecast) }}
      />
      <div className="absolute inset-y-0 left-1/2 border-l border-ink/20" />
      {real !== undefined && (
        <div
          className="absolute top-1/2 size-3.5 -translate-1/2 rounded-full border-2 border-white bg-ink"
          style={{ left: place(real) }}
        />
      )}
    </div>
  );
}
