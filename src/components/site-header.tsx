import Link from "next/link";
import { LogoMark, Wordmark } from "./logo";
import { ThemeToggle } from "./theme-toggle";
import { AccountButton } from "./account-button";
import { NavLinks, MobileNav } from "./nav-links";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b-[3px] border-ui bg-card">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="freedailychesspuzzles, home">
          <LogoMark className="size-8" />
          <span className="hidden min-[420px]:inline">
            <Wordmark />
          </span>
        </Link>
        <NavLinks />
        <div className="ml-auto flex items-center gap-2.5">
          <ThemeToggle />
          <AccountButton />
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
