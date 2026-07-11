"use client";

import { useMemo, useState } from "react";
import { todayString } from "@/lib/time";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function pad(n: number) {
  return String(n).padStart(2, "0");
}
function ymd(year: number, month0: number, day: number) {
  return `${year}-${pad(month0 + 1)}-${pad(day)}`;
}
function daysInMonth(year: number, month0: number) {
  return new Date(year, month0 + 1, 0).getDate();
}
function firstWeekday(year: number, month0: number) {
  return new Date(year, month0, 1).getDay(); // 0=Sun
}

interface CalendarProps {
  /** Currently selected date 'YYYY-MM-DD' or null. */
  value: string | null;
  onSelect: (date: string) => void;
  /** Earliest selectable date (inclusive). Defaults to today. */
  minDate?: string;
  /**
   * If provided, ONLY these dates are selectable (and get a marker dot).
   * Used on the public booking page so visitors can only pick real available dates.
   */
  enabledDates?: Set<string>;
  /** Month to open on ('YYYY-MM-DD'); defaults to value, else first enabled date, else today. */
  initialMonth?: string;
}

export function Calendar({
  value,
  onSelect,
  minDate,
  enabledDates,
  initialMonth,
}: CalendarProps) {
  const today = useMemo(() => todayString(), []);
  const floor = minDate ?? today;

  const seed = initialMonth ?? value ?? floor;
  const [seedY, seedM] = seed.split("-").map(Number);
  const [view, setView] = useState({ year: seedY, month0: seedM - 1 });

  const grid = useMemo(() => {
    const total = daysInMonth(view.year, view.month0);
    const lead = firstWeekday(view.year, view.month0);
    const cells: (string | null)[] = [];
    for (let i = 0; i < lead; i++) cells.push(null);
    for (let d = 1; d <= total; d++) cells.push(ymd(view.year, view.month0, d));
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [view]);

  function shiftMonth(delta: number) {
    setView((v) => {
      const m = v.month0 + delta;
      const year = v.year + Math.floor(m / 12);
      const month0 = ((m % 12) + 12) % 12;
      return { year, month0 };
    });
  }

  function isSelectable(date: string) {
    if (date < floor) return false;
    if (enabledDates && !enabledDates.has(date)) return false;
    return true;
  }

  return (
    <div className="select-none">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => shiftMonth(-1)}
          className="btn-ghost h-9 w-9 !p-0"
          aria-label="Previous month"
        >
          ‹
        </button>
        <div className="text-sm font-semibold text-slate-800">
          {MONTHS[view.month0]} {view.year}
        </div>
        <button
          type="button"
          onClick={() => shiftMonth(1)}
          className="btn-ghost h-9 w-9 !p-0"
          aria-label="Next month"
        >
          ›
        </button>
      </div>

      <div className="mb-1 grid grid-cols-7 text-center text-xs font-medium text-slate-400">
        {WEEKDAYS.map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {grid.map((date, i) => {
          if (!date) return <div key={`empty-${i}`} />;
          const day = Number(date.split("-")[2]);
          const selectable = isSelectable(date);
          const selected = date === value;
          const marked = enabledDates?.has(date);
          const isToday = date === today;

          return (
            <button
              key={date}
              type="button"
              disabled={!selectable}
              onClick={() => onSelect(date)}
              aria-pressed={selected}
              className={[
                "relative flex h-10 items-center justify-center rounded-lg text-sm transition-colors",
                selected
                  ? "bg-brand-600 font-semibold text-white"
                  : selectable
                    ? "text-slate-700 hover:bg-brand-50"
                    : "text-slate-300",
                !selected && isToday ? "ring-1 ring-inset ring-brand-300" : "",
              ].join(" ")}
            >
              {day}
              {marked && !selected ? (
                <span className="absolute bottom-1.5 h-1 w-1 rounded-full bg-brand-500" />
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
