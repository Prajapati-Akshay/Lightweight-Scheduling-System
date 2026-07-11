"use client";

import { useMemo, useState } from "react";
import { Calendar } from "@/components/Calendar";
import { Field } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";
import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { apiFetch, ApiError } from "@/lib/api-client";
import { bookingSchema } from "@/lib/validation";
import { formatDateLabel, formatTimeLabel } from "@/lib/time";
import type {
  BookingConfirmationDTO,
  PublicBookingDataDTO,
  Slot,
} from "@/types";

export function BookingClient({
  initialData,
}: {
  initialData: PublicBookingDataDTO;
}) {
  const { toast } = useToast();
  const [data, setData] = useState(initialData);
  const firstDate = data.dates[0]?.date ?? null;

  const [selectedDate, setSelectedDate] = useState<string | null>(firstDate);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [visitor, setVisitor] = useState({ name: "", email: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<BookingConfirmationDTO | null>(null);

  const enabledDates = useMemo(
    () => new Set(data.dates.map((d) => d.date)),
    [data.dates],
  );

  const slotsForSelected = useMemo(
    () => data.dates.find((d) => d.date === selectedDate)?.slots ?? [],
    [data.dates, selectedDate],
  );

  const hasAvailability = data.dates.length > 0;

  async function refresh(): Promise<PublicBookingDataDTO | null> {
    try {
      const fresh = await apiFetch<PublicBookingDataDTO>(`/api/book/${data.slug}`);
      setData(fresh);
      return fresh;
    } catch {
      return null;
    }
  }

  function pickDate(date: string) {
    setSelectedDate(date);
    setSelectedSlot(null);
    setError(null);
  }

  async function book() {
    if (!selectedDate || !selectedSlot) return;
    setError(null);
    setFieldErrors({});

    const payload = {
      date: selectedDate,
      startTime: selectedSlot.start,
      name: visitor.name,
      email: visitor.email,
    };
    const parsed = bookingSchema.safeParse(payload);
    if (!parsed.success) {
      const fe: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (!fe[key]) fe[key] = issue.message;
      }
      setFieldErrors(fe);
      return;
    }

    setBooking(true);
    try {
      const result = await apiFetch<BookingConfirmationDTO>(
        `/api/book/${data.slug}`,
        { method: "POST", body: JSON.stringify(parsed.data) },
      );
      setConfirmed(result);
      toast("Booked! See you then.", "success");
      await refresh(); // the booked slot disappears for everyone on this link
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.fields) setFieldErrors(err.fields);
        if (err.status === 409) {
          toast("That slot was just taken — refreshed the times.", "error");
          const fresh = await refresh();
          setSelectedSlot(null);
          if (fresh && !fresh.dates.some((d) => d.date === selectedDate)) {
            setSelectedDate(fresh.dates[0]?.date ?? null);
          }
        }
      } else {
        setError("Unexpected error. Please try again.");
      }
    } finally {
      setBooking(false);
    }
  }

  function bookAnother() {
    setConfirmed(null);
    setSelectedSlot(null);
    setSelectedDate(data.dates[0]?.date ?? null);
    setVisitor({ name: "", email: "" });
  }

  // ---- Confirmation ----
  if (confirmed) {
    return (
      <Shell organizerName={data.organizerName} slotMinutes={data.slotMinutes}>
        <div className="card mx-auto max-w-md p-8 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-3xl text-emerald-600">
            ✓
          </div>
          <h2 className="mt-5 text-2xl font-bold text-slate-900">You&apos;re booked!</h2>
          <div className="mt-4 rounded-2xl bg-slate-50 p-4">
            <p className="text-slate-600">{formatDateLabel(confirmed.date)}</p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {formatTimeLabel(confirmed.startTime)} – {formatTimeLabel(confirmed.endTime)}
            </p>
          </div>
          {hasAvailabilityAfter(data) ? (
            <button onClick={bookAnother} className="btn-secondary mt-6">
              Book another time
            </button>
          ) : (
            <p className="mt-6 text-sm text-slate-400">No other times remain.</p>
          )}
        </div>
      </Shell>
    );
  }

  // ---- Booking ----
  return (
    <Shell organizerName={data.organizerName} slotMinutes={data.slotMinutes}>
      {!hasAvailability ? (
        <div className="card mx-auto max-w-md p-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
            🗓️
          </div>
          <p className="text-lg font-semibold text-slate-900">
            No available times right now
          </p>
          <p className="mt-2 text-sm text-slate-500">
            Everything has been booked or availability hasn&apos;t been set. Please check
            back later.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <section className="card p-6">
            <StepHeader n={1} label="Pick a date" />
            <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
              <Calendar
                value={selectedDate}
                onSelect={pickDate}
                enabledDates={enabledDates}
                initialMonth={firstDate ?? undefined}
              />
            </div>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-brand-500" />
              Dots mark dates with open times.
            </p>
          </section>

          <section className="card p-6">
            <StepHeader n={2} label="Pick a time" />

            {!selectedDate ? (
              <p className="mt-4 text-sm text-slate-400">
                Select a date to see open times.
              </p>
            ) : slotsForSelected.length === 0 ? (
              <p className="mt-4 text-sm text-slate-400">
                No open times left on {formatDateLabel(selectedDate)}.
              </p>
            ) : (
              <>
                <p className="mt-4 text-sm font-medium text-slate-700">
                  {formatDateLabel(selectedDate)}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {slotsForSelected.map((slot) => {
                    const active = selectedSlot?.start === slot.start;
                    return (
                      <button
                        key={slot.start}
                        type="button"
                        onClick={() => {
                          setSelectedSlot(slot);
                          setError(null);
                        }}
                        aria-pressed={active}
                        className={[
                          "rounded-full border px-4 py-2 text-sm font-semibold transition-all",
                          active
                            ? "border-brand-600 bg-brand-600 text-white shadow-glow"
                            : "border-slate-200 bg-white text-slate-700 hover:border-brand-400 hover:bg-brand-50",
                        ].join(" ")}
                      >
                        {formatTimeLabel(slot.start)}
                      </button>
                    );
                  })}
                </div>

                {selectedSlot ? (
                  <div className="mt-6 space-y-4 border-t border-slate-100 pt-5 animate-fade-in">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <Field
                        label="Your name (optional)"
                        name="name"
                        placeholder="Ada Lovelace"
                        value={visitor.name}
                        error={fieldErrors.name}
                        onChange={(e) =>
                          setVisitor((v) => ({ ...v, name: e.target.value }))
                        }
                      />
                      <Field
                        label="Your email (optional)"
                        name="email"
                        type="email"
                        placeholder="you@example.com"
                        value={visitor.email}
                        error={fieldErrors.email}
                        onChange={(e) =>
                          setVisitor((v) => ({ ...v, email: e.target.value }))
                        }
                      />
                    </div>

                    {error ? <Alert variant="error">{error}</Alert> : null}

                    <button
                      onClick={book}
                      className="btn-primary w-full"
                      disabled={booking}
                    >
                      {booking ? <Spinner /> : null}
                      Book {formatTimeLabel(selectedSlot.start)} –{" "}
                      {formatTimeLabel(selectedSlot.end)}
                    </button>
                  </div>
                ) : (
                  error && (
                    <div className="mt-4">
                      <Alert variant="error">{error}</Alert>
                    </div>
                  )
                )}
              </>
            )}
          </section>
        </div>
      )}
    </Shell>
  );
}

function hasAvailabilityAfter(data: PublicBookingDataDTO) {
  return data.dates.some((d) => d.slots.length > 0);
}

function StepHeader({ n, label }: { n: number; label: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
        {n}
      </span>
      <h2 className="text-base font-semibold text-slate-900">{label}</h2>
    </div>
  );
}

function Shell({
  organizerName,
  slotMinutes,
  children,
}: {
  organizerName: string | null;
  slotMinutes: number;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-aurora min-h-screen">
      <header className="border-b border-slate-200/70 bg-white/70 backdrop-blur">
        <div className="mx-auto max-w-4xl px-6 py-4">
          <span className="flex items-center gap-2 font-display text-lg font-bold text-brand-700">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-white shadow-glow">
              S
            </span>
            Slotly
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-6 py-10">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900">
            Book time{organizerName ? ` with ${organizerName}` : ""}
          </h1>
          <span className="badge-brand">{slotMinutes}-minute sessions</span>
        </div>
        {children}
      </main>
    </div>
  );
}
