const CURRENCIES = [
  ["INR", "₹"],
  ["USD", "$"],
];

export default function CurrencySwitch({ value, onChange }) {
  return (
    <div role="group" aria-label="Currency" className="flex rounded-xl bg-soft p-1">
      {CURRENCIES.map(([name, sign]) => (
        <button
          key={name}
          aria-pressed={name === value}
          onClick={() => onChange(name)}
          className="h-9 w-11 cursor-pointer rounded-lg text-lg text-quiet aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:shadow-sm"
        >
          {sign}
        </button>
      ))}
    </div>
  );
}
