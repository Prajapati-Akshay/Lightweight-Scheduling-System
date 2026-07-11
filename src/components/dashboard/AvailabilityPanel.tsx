"use client";

import { useMemo, useState } from "react";
import { Calendar } from "@/components/Calendar";
import { Field } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";
import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { apiFetch, ApiError } from "@/lib/api-client";
import { availabilitySchema, SLOT_MINUTES_OPTIONS } from "@/lib/validation";
import { formatDateLabel, formatTimeLabel } from "@/lib/time";
import type { AvailabilityDTO, GeneratedLinkDTO } from "@/types";

export function AvailabilityPanel({
  onLinkCreated,
}: {
  onLinkCreated: () => void;
}) {
  const { toast } = useToast();

  const [date, setDate] = useState<string | null>(null);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  // Offline list — populated ONLY from save responses (no GET endpoint), so a page
  // refresh clears it while the data stays saved in the system.
  const [slots, setSlots] = useState<AvailabilityDTO[]>([]);

  const [slotMinutes, setSlotMinutes] = useState(30);
  const [generating, setGenerating] = useState(false);
  const [recentLink, setRecentLink] = useState<GeneratedLinkDTO | null>(null);

  const sortedSlots = useMemo(
    () =>
      [...slots].sort((a, b) =>
        a.date === b.date
          ? a.startTime.localeCompare(b.startTime)
          : a.date.localeCompare(b.date),
      ),
    [slots],
  );

  async function saveAvailability(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});

    if (!date) {
      setErrors({ date: "Please pick a date on the calendar first." });
      return;
    }

    const parsed = availabilitySchema.safeParse({ date, startTime, endTime });
    if (!parsed.success) {
      const fe: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (!fe[key]) fe[key] = issue.message;
      }
      setErrors(fe);
      return;
    }

    setSaving(true);
    try {
      const saved = await apiFetch<AvailabilityDTO>("/api/availability", {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      setSlots((prev) => [...prev, saved]);
      toast(
        `Saved ${formatDateLabel(saved.date)} · ${formatTimeLabel(saved.startTime)}–${formatTimeLabel(saved.endTime)}`,
        "success",
      );
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields ?? {});
        if (!err.fields) toast(err.message, "error");
      } else {
        toast("Unexpected error. Please try again.", "error");
      }
    } finally {
      setSaving(false);
    }
  }

  async function generateLink() {
    setGenerating(true);
    try {
      const link = await apiFetch<GeneratedLinkDTO>("/api/links", {
        method: "POST",
        body: JSON.stringify({ slotMinutes }),
      });
      setRecentLink(link);
      toast("Booking link created", "success");
      onLinkCreated();
    } catch (err) {
      toast(
        err instanceof ApiError ? err.message : "Could not generate a link.",
        "error",
      );
    } finally {
      setGenerating(false);
    }
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied to clipboard", "success");
    } catch {
      toast("Copy failed — select the text manually.", "error");
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Builder */}
      <section className="card p-6 lg:col-span-3">
        <div className="mb-1 flex items-center gap-2">
          <h2 className="text-lg font-semibold text-slate-900">Add a window</h2>
          <span className="badge-brand">Step 1</span>
        </div>
        <p className="mb-4 text-sm text-slate-500">
          Pick a date, then set the time range you&apos;re available.
        </p>

        <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
          <Calendar value={date} onSelect={setDate} />
        </div>
        {errors.date ? (
          <p className="mt-2 text-sm text-rose-600">{errors.date}</p>
        ) : null}

        <form onSubmit={saveAvailability} className="mt-5 space-y-4" noValidate>
          <div className="rounded-xl bg-brand-50/70 px-3.5 py-2.5 text-sm text-brand-800">
            {date ? (
              <>
                Selected:{" "}
                <span className="font-semibold">{formatDateLabel(date)}</span>
              </>
            ) : (
              "No date selected yet."
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field
              label="Start time"
              name="startTime"
              type="time"
              value={startTime}
              error={errors.startTime}
              onChange={(e) => setStartTime(e.target.value)}
            />
            <Field
              label="End time"
              name="endTime"
              type="time"
              value={endTime}
              error={errors.endTime}
              onChange={(e) => setEndTime(e.target.value)}
            />
          </div>

          <button type="submit" className="btn-primary w-full" disabled={saving}>
            {saving ? <Spinner /> : null}
            Save availability
          </button>
        </form>
      </section>

      {/* Saved list + generate */}
      <div className="space-y-6 lg:col-span-2">
        <section className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900">Saved windows</h2>
            <span className="badge-slate">{slots.length} this session</span>
          </div>

          {sortedSlots.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-slate-200 px-4 py-10 text-center">
              <p className="text-sm text-slate-400">
                Saved windows appear here as you add them.
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {sortedSlots.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-white px-3.5 py-2.5 text-sm"
                >
                  <span className="font-medium text-slate-800">
                    {formatDateLabel(s.date)}
                  </span>
                  <span className="badge-brand">
                    {formatTimeLabel(s.startTime)} – {formatTimeLabel(s.endTime)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-4 text-xs leading-relaxed text-slate-400">
            This list lives in your browser only and clears on refresh — the data stays
            saved in the system and is captured whenever you generate a link.
          </p>
        </section>

        <section className="card p-6">
          <div className="mb-1 flex items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-900">Generate link</h2>
            <span className="badge-brand">Step 2</span>
          </div>
          <p className="mb-4 text-sm text-slate-500">
            Snapshots your current availability into a shareable link.
          </p>

          <label className="label">Slot length</label>
          <div className="mb-4 grid grid-cols-4 gap-2">
            {SLOT_MINUTES_OPTIONS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setSlotMinutes(m)}
                className={[
                  "rounded-xl border px-2 py-2 text-sm font-semibold transition-colors",
                  slotMinutes === m
                    ? "border-brand-600 bg-brand-600 text-white shadow-glow"
                    : "border-slate-200 bg-white text-slate-600 hover:border-brand-300",
                ].join(" ")}
              >
                {m}m
              </button>
            ))}
          </div>

          <button
            onClick={generateLink}
            className="btn-primary w-full"
            disabled={generating}
          >
            {generating ? <Spinner /> : null}
            Generate booking link
          </button>

          {recentLink ? (
            <div className="mt-4 rounded-2xl border border-brand-100 bg-brand-50/50 p-3">
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={recentLink.url}
                  onFocus={(e) => e.currentTarget.select()}
                  className="input flex-1 text-xs"
                />
                <button
                  onClick={() => copy(recentLink.url)}
                  className="btn-secondary btn-sm shrink-0"
                >
                  Copy
                </button>
                <a
                  href={recentLink.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost btn-sm shrink-0"
                >
                  Open
                </a>
              </div>
              <p className="mt-1.5 text-xs text-brand-700">
                Captured {recentLink.windowCount}{" "}
                {recentLink.windowCount === 1 ? "window" : "windows"} · see all in the{" "}
                <span className="font-semibold">Links</span> tab.
              </p>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
