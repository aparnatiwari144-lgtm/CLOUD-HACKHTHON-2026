import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./globals.css";

export const metadata: Metadata = {
  title: "CloudWise",
  description: "Cloud service-model and cost advisor (25VA302, Problem 2)",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="dark">
      <body className="flex min-h-screen flex-col antialiased">
        <header className="border-b border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <Link
              href="/"
              className="flex items-center gap-2 font-bold tracking-tight text-[var(--text)]"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent)] font-mono text-sm font-black text-slate-950"
              >
                CW
              </span>
              <span>CloudWise</span>
            </Link>
            <nav className="flex items-center gap-3 sm:gap-4" aria-label="Main">
              <Link
                href="/compare"
                className="text-xs font-medium text-[var(--muted)] hover:text-[var(--accent)]"
              >
                Compare
              </Link>
              <Link
                href="/how-we-decide"
                className="text-xs font-medium text-[var(--muted)] hover:text-[var(--accent)]"
              >
                How we decide
              </Link>
              <Link
                href="/health"
                className="hidden text-xs font-medium text-[var(--muted)] hover:text-[var(--accent)] sm:inline"
              >
                /health
              </Link>
              <ThemeToggle />
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>

        <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
          <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-4 text-xs text-[var(--muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>All costs are simulated using the fictional ABES Cloud rate card.</p>
            <p>Nothing is really charged &middot; 25VA302 Problem 2</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
