import "./globals.css";
import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { NavBar } from "@/components/NavBar";
import { SuspendedBanner } from "@/components/SuspendedBanner";
import { getMe } from "@/components/lib/session";

// Trust & Authority fintech pairing (skill n5deal-style): IBM Plex Sans for UI
// text/headings, IBM Plex Mono for tabular financial figures (price/revenue/EBITDA).
// Loaded via next/font so both are actually self-hosted, not just declared fallbacks.
const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "N5Deal",
  description: "M&A deal marketplace prototype",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const me = await getMe();

  return (
    <html lang="ru" className={`${ibmPlexSans.variable} ${ibmPlexMono.variable}`}>
      <body className="min-h-screen bg-surface font-sans text-ink antialiased">
        <NavBar me={me} />
        {me?.user.status === "SUSPENDED" ? <SuspendedBanner /> : null}
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
