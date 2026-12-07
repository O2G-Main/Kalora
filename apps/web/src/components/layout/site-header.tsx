import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="flex w-full items-center justify-between border-b border-foreground/10 px-6 py-4 lg:px-10">
      <Link className="font-semibold tracking-tight" href="/">
        Kalora
      </Link>
      <nav aria-label="Main navigation" className="flex items-center gap-1">
        <Link
          className="rounded-full px-3 py-2 text-sm text-foreground/70 hover:bg-foreground/5 hover:text-foreground"
          href="/"
        >
          Home
        </Link>
      </nav>
    </header>
  );
}
