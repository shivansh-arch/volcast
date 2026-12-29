// A title, a big number, and a few words about it.
export default function Column({ title, big, children }) {
  return (
    <section className="min-h-36 pr-3 lg:min-h-44">
      <h2>{title}</h2>
      <p className="text-[clamp(24px,7.4vw,34px)] leading-tight font-semibold tracking-tight whitespace-nowrap tabular-nums lg:text-[clamp(40px,4.2vw,60px)]">
        {big}
      </p>
      <p className="max-w-80 text-balance text-quiet">{children}</p>
    </section>
  );
}
