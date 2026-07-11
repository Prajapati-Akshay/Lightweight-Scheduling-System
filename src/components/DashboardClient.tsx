"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AvailabilityPanel } from "@/components/dashboard/AvailabilityPanel";
import { LinksPanel } from "@/components/dashboard/LinksPanel";
import { AppointmentsPanel } from "@/components/dashboard/AppointmentsPanel";
import { apiFetch } from "@/lib/api-client";
import type { AppointmentDTO, AuthUserDTO, LinkSummaryDTO } from "@/types";

type Tab = "availability" | "links" | "appointments";

export function DashboardClient({ user }: { user: AuthUserDTO }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("availability");

  const [links, setLinks] = useState<LinkSummaryDTO[]>([]);
  const [appointments, setAppointments] = useState<AppointmentDTO[]>([]);
  const [loadingLinks, setLoadingLinks] = useState(true);
  const [loadingAppts, setLoadingAppts] = useState(true);

  const loadLinks = useCallback(async () => {
    setLoadingLinks(true);
    try {
      setLinks(await apiFetch<LinkSummaryDTO[]>("/api/links"));
    } catch {
      /* handled by empty state */
    } finally {
      setLoadingLinks(false);
    }
  }, []);

  const loadAppointments = useCallback(async () => {
    setLoadingAppts(true);
    try {
      setAppointments(await apiFetch<AppointmentDTO[]>("/api/appointments"));
    } catch {
      /* handled by empty state */
    } finally {
      setLoadingAppts(false);
    }
  }, []);

  useEffect(() => {
    loadLinks();
    loadAppointments();
  }, [loadLinks, loadAppointments]);

  const upcomingCount = useMemo(
    () => appointments.filter((a) => !a.isPast).length,
    [appointments],
  );

  async function logout() {
    await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
    router.refresh();
  }

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "availability", label: "Availability" },
    { id: "links", label: "Links", count: links.length },
    { id: "appointments", label: "Appointments", count: appointments.length },
  ];

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3.5">
          <span className="flex items-center gap-2 font-display text-lg font-bold text-brand-700">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-white shadow-glow">
              S
            </span>
            Slotly
          </span>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-500 sm:inline">
              {user.name ? `${user.name} · ` : ""}
              {user.email}
            </span>
            <button onClick={logout} className="btn-secondary btn-sm">
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome{user.name ? `, ${user.name.split(" ")[0]}` : ""} 👋
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Set your availability, share a link, and track who books.
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <StatCard label="Booking links" value={links.length} icon="🔗" />
          <StatCard label="Total appointments" value={appointments.length} icon="📇" />
          <StatCard
            label="Upcoming"
            value={upcomingCount}
            icon="⏳"
            accent
          />
        </div>

        {/* Tabs */}
        <div className="mt-8 flex gap-1 rounded-2xl border border-slate-200 bg-white p-1 shadow-soft">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={[
                "flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors",
                tab === t.id
                  ? "bg-brand-600 text-white shadow-glow"
                  : "text-slate-600 hover:bg-slate-50",
              ].join(" ")}
            >
              {t.label}
              {typeof t.count === "number" && t.count > 0 ? (
                <span
                  className={[
                    "rounded-full px-1.5 py-0.5 text-[11px] font-bold",
                    tab === t.id ? "bg-white/25 text-white" : "bg-slate-100 text-slate-500",
                  ].join(" ")}
                >
                  {t.count}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        {/* Panels */}
        <div className="mt-6 animate-fade-in">
          {tab === "availability" ? (
            <AvailabilityPanel
              onLinkCreated={() => {
                loadLinks();
                loadAppointments();
              }}
            />
          ) : null}
          {tab === "links" ? (
            <LinksPanel links={links} loading={loadingLinks} />
          ) : null}
          {tab === "appointments" ? (
            <AppointmentsPanel
              appointments={appointments}
              loading={loadingAppts}
              onChanged={() => {
                loadAppointments();
                loadLinks();
              }}
            />
          ) : null}
        </div>
      </main>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  accent = false,
}: {
  label: string;
  value: number;
  icon: string;
  accent?: boolean;
}) {
  return (
    <div
      className={[
        "card flex items-center gap-4 p-4",
        accent ? "bg-linear-to-br from-brand-600 to-brand-700 text-white" : "",
      ].join(" ")}
    >
      <div
        className={[
          "flex h-11 w-11 items-center justify-center rounded-2xl text-xl",
          accent ? "bg-white/15" : "bg-brand-50",
        ].join(" ")}
      >
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold leading-none">{value}</p>
        <p
          className={[
            "mt-1 text-xs font-medium",
            accent ? "text-white/80" : "text-slate-500",
          ].join(" ")}
        >
          {label}
        </p>
      </div>
    </div>
  );
}
