import type { Metadata } from "next";

import { AppShell } from "@/components/app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: "Konkurrentanalyse",
  description: "Lokal-kørbar konkurrentanalyse til websites med crawl, AI og historik."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="da">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}

