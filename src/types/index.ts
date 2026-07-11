import type { Slot } from "@/lib/time";

export type { Slot };

/** A saved availability window as returned by POST /api/availability. */
export interface AvailabilityDTO {
  id: string;
  date: string; // 'YYYY-MM-DD'
  startTime: string; // 'HH:mm'
  endTime: string; // 'HH:mm'
}

/** Response of POST /api/links. */
export interface GeneratedLinkDTO {
  slug: string;
  url: string;
  windowCount: number;
}

/** One booking link with usage stats, for GET /api/links. */
export interface LinkSummaryDTO {
  slug: string;
  url: string;
  slotMinutes: number;
  windowCount: number;
  bookingCount: number;
  createdAt: string; // ISO
}

/** One booked appointment, for GET /api/appointments. */
export interface AppointmentDTO {
  id: string;
  linkSlug: string;
  date: string; // 'YYYY-MM-DD'
  startTime: string; // 'HH:mm'
  endTime: string; // 'HH:mm'
  bookedName: string | null;
  bookedEmail: string | null;
  createdAt: string; // ISO
  isPast: boolean;
}

/** One available date + its remaining (unbooked) slots, for the public page. */
export interface AvailableDateDTO {
  date: string; // 'YYYY-MM-DD'
  slots: Slot[]; // only slots that are still open
}

/** Response of GET /api/book/[slug]. */
export interface PublicBookingDataDTO {
  slug: string;
  slotMinutes: number;
  organizerName: string | null;
  dates: AvailableDateDTO[];
}

/** Response of POST /api/book/[slug]. */
export interface BookingConfirmationDTO {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
}

export interface AuthUserDTO {
  id: string;
  email: string;
  name: string | null;
}
