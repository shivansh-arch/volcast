const CURRENCIES = [
  ["INR", "₹"],
  ["USD", "$"],
];

export default function CurrencySwitch({ value, onChange }) {
  return (
    <div role="group" aria-label="Currency" className="-mr-3.5">
      {CURRENCIES.map(([name, sign]) => (
        <button
          key={name}
          aria-pressed={name === value}
          onClick={() => onChange(name)}
          className="size-11 cursor-pointer text-xl text-quiet aria-pressed:font-bold aria-pressed:text-ink"
        >
          {sign}
        </button>
      ))}
    </div>
  );
}
