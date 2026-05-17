import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LexGuard — AI Contract Intelligence",
  description:
    "Multi-agent AI that reads contracts so you don't have to. Detects risky clauses, simulates worst-case scenarios, and rewrites them in your favor.",
  openGraph: {
    title: "LexGuard — AI Contract Intelligence",
    description: "Read the contract before it reads you.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <div className="min-h-screen bg-gradient-to-b from-ink-950 via-ink-950 to-ink-900">
          {children}
        </div>
      </body>
    </html>
  );
}
