// The bar at the top: the name, a link to each page, and what App puts on the right.
// On a phone the links sit at the bottom of the screen, close to your thumb.
export default function Header({ onRecord, children }) {
  return (
    <header className="flex h-16 items-center border-b border-line px-5 lg:px-8">
      <h1 className="flex items-center gap-2.5 text-xl font-bold">
        <img src="/icon.svg" alt="" className="size-7 rounded-md" />
        volcast
      </h1>
      <nav className="flex max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-10 max-lg:border-t max-lg:border-line max-lg:bg-white lg:ml-12 lg:gap-8">
        <PageLink to="#forecast" here={!onRecord}>
          Forecast
        </PageLink>
        <PageLink to="#track-record" here={onRecord}>
          Track record
        </PageLink>
      </nav>
      <div className="ml-auto">{children}</div>
    </header>
  );
}

function PageLink({ to, here, children }) {
  return (
    <a
      href={to}
      onClick={() => window.scrollTo(0, 0)} // begin at the top of the other page
      aria-current={here ? "page" : undefined}
      className="flex h-16 items-center border-ink text-quiet hover:text-ink aria-[current]:font-semibold aria-[current]:text-ink max-lg:flex-1 max-lg:justify-center max-lg:aria-[current]:border-t-2 lg:aria-[current]:border-b-2"
    >
      {children}
    </a>
  );
}
