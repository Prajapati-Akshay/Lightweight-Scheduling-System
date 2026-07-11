"use client";

import { useMemo, useState } from "react";
import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { apiFetch, ApiError } from "@/lib/api-client";
import { formatDateLabel, formatTimeLabel } from "@/lib/time";
import type { AppointmentDTO } from "@/types";

/** Who booked the slot — name, else email, else "Guest". */
function personLabel(a: AppointmentDTO): string {
  return a.bookedName?.trim() || a.bookedEmail?.trim() || "Guest";
}
function personInitial(a: AppointmentDTO): string {
  const src = a.bookedName?.trim() || a.bookedEmail?.trim() || "G";
  return src.charAt(0).toUpperCase();
}

export function AppointmentsPanel({
  appointments,
  loading,
  onChanged,
}: {
  appointments: AppointmentDTO[];
  loading: boolean;
  onChanged: () => void;
}) {
  const { toast } = useToast();
  const [cancelling, setCancelling] = useState<string | null>(null);

  const { upcoming, past } = useMemo(() => {
    const upcoming = appointments.filter((a) => !a.isPast);
    const past = appointments.filter((a) => a.isPast);
    return { upcoming, past };
  }, [appointments]);

  async function cancel(id: string) {
    if (!window.confirm("Cancel this appointment? The slot will reopen for booking.")) {
      return;
    }
    setCancelling(id);
    try {
      await apiFetch(`/api/appointments/${id}`, { method: "DELETE" });
      toast("Appointment cancelled", "success");
      onChanged();
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : "Could not cancel appointment.",
        "error",
      );
    } finally {
      setCancelling(null);
    }
  }

  if (loading) {
    return (
      <div className="card flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
        <Spinner className="text-brand-600" /> Loading appointments…
      </div>
    );
  }

  if (appointments.length === 0) {
    return (
      <div className="card p-12 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-2xl">
          📇
        </div>
        <p className="text-base font-semibold text-slate-900">No appointments yet</p>
        <p className="mt-1 text-sm text-slate-500">
          When someone books through one of your links, it shows up here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <Section
        title="Upcoming"
        count={upcoming.length}
        items={upcoming}
        cancelling={cancelling}
        onCancel={cancel}
      />
      {past.length > 0 ? (
        <Section
          title="Past"
          count={past.length}
          items={past}
          cancelling={cancelling}
          onCancel={cancel}
          muted
        />
      ) : null}
    </div>
  );
}

function Section({
  title,
  count,
  items,
  cancelling,
  onCancel,
  muted = false,
}: {
  title: string;
  count: number;
  items: AppointmentDTO[];
  cancelling: string | null;
  onCancel: (id: string) => void;
  muted?: boolean;
}) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          {title}
        </h3>
        <span className="badge-slate">{count}</span>
      </div>

      {items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-400">
          Nothing {title.toLowerCase()}.
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((a) => (
            <li
              key={a.id}
              className={`card flex flex-wrap items-center gap-4 p-4 ${muted ? "opacity-75" : ""}`}
            >
              {/* Person avatar — leads the card so the organizer immediately sees who booked */}
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-brand-500 to-brand-700 text-lg font-bold text-white">
                {personInitial(a)}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate font-semibold text-slate-900">
                    {personLabel(a)}
                  </p>
                  {!muted ? <span className="badge-emerald">Booked</span> : null}
                </div>
                <p className="truncate text-sm text-slate-500">
                  {formatDateLabel(a.date)} · {formatTimeLabel(a.startTime)} –{" "}
                  {formatTimeLabel(a.endTime)}
                </p>
                {a.bookedName && a.bookedEmail ? (
                  <p className="truncate text-xs text-slate-400">{a.bookedEmail}</p>
                ) : null}
              </div>

              <span className="badge-slate shrink-0 font-mono">/{a.linkSlug}</span>

              <button
                onClick={() => onCancel(a.id)}
                className="btn-danger btn-sm shrink-0"
                disabled={cancelling === a.id}
              >
                {cancelling === a.id ? <Spinner className="text-rose-600" /> : null}
                Cancel
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
