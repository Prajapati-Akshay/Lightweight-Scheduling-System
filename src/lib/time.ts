// Timezone-free date/time helpers.
// All dates are 'YYYY-MM-DD' and times are 'HH:mm' (24-hour). Working purely with
// strings + minute integers avoids every Date/timezone footgun in slot math.

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export interface Slot {
  /** 'HH:mm' inclusive start */
  start: string;
  /** 'HH:mm' exclusive end */
  end: string;
}

export function isValidDateString(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  if (m < 1 || m > 12) return false;
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return d >= 1 && d <= daysInMonth;
}

export function isValidTimeString(value: string): boolean {
  return TIME_RE.test(value);
}

/** 'HH:mm' -> minutes since midnight. */
export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** minutes since midnight -> 'HH:mm'. */
export function fromMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Today's date as 'YYYY-MM-DD' in the given IANA timezone (default: server local). */
export function todayString(timeZone?: string): string {
  const now = new Date();
  // en-CA gives ISO-like YYYY-MM-DD formatting.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Compare two 'YYYY-MM-DD' strings. Lexicographic compare is correct for this format. */
export function isPastDate(date: string, today = todayString()): boolean {
  return date < today;
}

/**
 * Break a [start, end) window into fixed-length slots.
 * A trailing partial period shorter than slotMinutes is dropped, so every slot is
 * exactly slotMinutes long (e.g. 09:00–10:20 @ 30m -> 09:00, 09:30 — never 10:00–10:20).
 */
export function generateSlots(
  start: string,
  end: string,
  slotMinutes: number,
): Slot[] {
  const startMin = toMinutes(start);
  const endMin = toMinutes(end);
  const slots: Slot[] = [];
  for (let t = startMin; t + slotMinutes <= endMin; t += slotMinutes) {
    slots.push({ start: fromMinutes(t), end: fromMinutes(t + slotMinutes) });
  }
  return slots;
}

/** Format 'HH:mm' as a friendly 12-hour label, e.g. '09:30' -> '9:30 AM'. */
export function formatTimeLabel(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const period = h < 12 ? "AM" : "PM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

/** Format 'YYYY-MM-DD' as e.g. 'Mon, Jul 14, 2025'. */
export function formatDateLabel(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(dt);
}
