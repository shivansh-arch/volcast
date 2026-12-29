// A title, a big number, and a few words about it.
export default function Column({ title, big, children }) {
  return (
    <section>
      <h2 className="flex h-7 items-center gap-2 font-semibold">{title}</h2>
      <p className="mt-1 h-[1.2em] text-[clamp(25px,7.6vw,34px)] leading-[1.2] font-semibold tracking-tight whitespace-nowrap tabular-nums lg:text-[clamp(38px,3.6vw,56px)]">
        {big}
      </p>
      <p className="mt-1 max-w-96 text-base text-pretty text-quiet lg:text-[17px]">{children}</p>
    </section>
  );
}
