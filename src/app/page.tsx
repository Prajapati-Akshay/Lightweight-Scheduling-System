import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

const FEATURES = [
  {
    icon: "🗓️",
    title: "Set your availability",
    body: "Pick dates and time ranges on a clean calendar. Save as many windows as you like.",
  },
  {
    icon: "🔗",
    title: "Share a link",
    body: "Generate a unique booking link that snapshots your availability — share it anywhere.",
  },
  {
    icon: "✅",
    title: "Conflict-free booking",
    body: "Once a slot is booked it disappears. No double-bookings, guaranteed at the database.",
  },
];

export default async function HomePage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <main className="bg-aurora min-h-screen">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <span className="flex items-center gap-2 font-display text-lg font-bold text-brand-700">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-white shadow-glow">
            S
          </span>
          Slotly
        </span>
        <div className="flex items-center gap-2">
          <Link href="/login" className="btn-ghost btn-sm">
            Sign in
          </Link>
          <Link href="/signup" className="btn-primary btn-sm">
            Get started
          </Link>
        </div>
      </nav>

      <section className="mx-auto max-w-3xl px-6 pb-16 pt-16 text-center sm:pt-24">
        <span className="badge-brand animate-fade-in text-sm">
          📅 Scheduling, made simple
        </span>
        <h1 className="mt-5 animate-slide-up text-4xl font-bold tracking-tight text-slate-900 sm:text-6xl">
          Share your time.
          <br />
          <span className="bg-linear-to-r from-brand-600 to-brand-400 bg-clip-text text-transparent">
            Book without the clutter.
          </span>
        </h1>
        <p className="mx-auto mt-6 max-w-xl animate-slide-up text-lg text-slate-600">
          Define when you&apos;re free, generate a link, and let others book open slots.
          Once a time&apos;s taken, it&apos;s gone — no back-and-forth, no double-bookings.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/signup" className="btn-primary px-6 py-3 text-base">
            Create your free account
          </Link>
          <Link href="/login" className="btn-secondary px-6 py-3 text-base">
            Sign in
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-5 px-6 pb-24 sm:grid-cols-3">
        {FEATURES.map((f) => (
          <div key={f.title} className="card p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-2xl">
              {f.icon}
            </div>
            <h3 className="mt-4 text-lg font-semibold text-slate-900">{f.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{f.body}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
