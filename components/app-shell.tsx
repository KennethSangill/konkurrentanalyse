import Link from "next/link";
import { ReactNode } from "react";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <Link href="/new" className="brand">
            Konkurrentanalyse
          </Link>
          <p className="tagline">Pragmatisk website intelligence for positioning, messaging og content gaps.</p>
        </div>
        <nav className="topnav">
          <Link href="/new">Ny analyse</Link>
          <Link href="/analyses">Historik</Link>
          <a href="/api/health" target="_blank" rel="noreferrer">
            Health
          </a>
        </nav>
      </header>
      <main className="page">{children}</main>
    </div>
  );
}

