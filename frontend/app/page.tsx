import { Bot, Eye, Gavel, ShieldAlert } from "lucide-react";
import { Upload } from "@/components/Upload";

const FEATURES = [
  {
    icon: ShieldAlert,
    title: "Severity-scored risks",
    body: "Every clause flagged low / medium / high / critical with a plain-English rationale.",
  },
  {
    icon: Eye,
    title: "Worst-case scenarios",
    body: "A Devil's Advocate agent walks through how each clause could bite you in practice.",
  },
  {
    icon: Gavel,
    title: "Negotiation rewrites",
    body: "One click and the Negotiator agent returns a rewritten clause plus talking points.",
  },
  {
    icon: Bot,
    title: "Live reasoning trace",
    body: "Watch four specialist agents debate your contract in real time — no black boxes.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-12">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-accent-600 text-white">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <span className="text-lg font-semibold tracking-tight">LexGuard</span>
        </div>
        <nav className="flex items-center gap-6 text-sm text-ink-400">
          <a
            className="transition-colors hover:text-ink-100"
            href="https://github.com/anthropics/claude-code"
            target="_blank"
            rel="noopener"
          >
            GitHub
          </a>
          <a className="transition-colors hover:text-ink-100" href="#how">
            How it works
          </a>
        </nav>
      </header>

      <section className="mt-20 flex flex-col items-center text-center">
        <span className="pill mb-6 bg-accent/15 text-accent-200 ring-1 ring-accent/30">
          Powered by Gemini 2.0 Flash · Multi-agent reasoning · Vertex AI
        </span>
        <h1 className="max-w-3xl text-5xl font-bold leading-tight tracking-tight md:text-6xl">
          Read the contract <span className="text-accent">before it reads you.</span>
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-ink-300">
          Upload any employment, vendor, ToS, rental, or privacy agreement. LexGuard&apos;s
          four-agent pipeline extracts every risky clause, simulates worst-case outcomes, and
          rewrites the worst ones in your favor.
        </p>

        <div className="mt-12 flex w-full justify-center">
          <Upload />
        </div>
      </section>

      <section id="how" className="mt-32">
        <h2 className="text-center text-3xl font-semibold tracking-tight">
          Four agents. One contract. Zero black boxes.
        </h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-ink-400">
          Each agent has a narrow role and a focused prompt. You see the entire reasoning
          chain stream live as your document is analyzed.
        </p>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="card">
              <Icon className="mb-3 h-6 w-6 text-accent" />
              <h3 className="text-base font-semibold text-ink-100">{title}</h3>
              <p className="mt-2 text-sm text-ink-400">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-32 flex flex-col items-center gap-2 border-t border-ink-800 pt-8 text-xs text-ink-500">
        <p>
          LexGuard is a decision-support tool, not legal advice. Consult a qualified
          attorney for binding decisions.
        </p>
        <p>Built for the LexGuard hackathon · MIT licensed</p>
      </footer>
    </main>
  );
}
