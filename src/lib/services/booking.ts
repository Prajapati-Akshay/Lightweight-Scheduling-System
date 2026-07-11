import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  fromMinutes,
  generateSlots,
  isPastDate,
  toMinutes,
  type Slot,
} from "@/lib/time";
import { ConflictError, NotFoundError } from "@/lib/errors";
import type {
  AppointmentDTO,
  AvailableDateDTO,
  BookingConfirmationDTO,
  PublicBookingDataDTO,
} from "@/types";
import type { BookingInput } from "@/lib/validation";

function bookedKey(date: string, startTime: string) {
  return `${date}__${startTime}`;
}

/**
 * Compute what a public visitor should see for a link: future dates only, each with
 * its still-open slots (booked slots removed). Returns null when the slug is unknown
 * so the caller can render a 404.
 */
export async function getPublicBookingData(
  slug: string,
): Promise<PublicBookingDataDTO | null> {
  const link = await prisma.bookingLink.findUnique({
    where: { slug },
    select: {
      slug: true,
      slotMinutes: true,
      user: { select: { name: true } },
      windows: {
        select: { date: true, startTime: true, endTime: true },
        orderBy: [{ date: "asc" }, { startTime: "asc" }],
      },
      bookings: { select: { date: true, startTime: true } },
    },
  });

  if (!link) return null;

  const booked = new Set(link.bookings.map((b) => bookedKey(b.date, b.startTime)));

  // Merge windows by date, generate slots, drop booked slots and past dates.
  const byDate = new Map<string, Slot[]>();
  for (const w of link.windows) {
    if (isPastDate(w.date)) continue;
    const slots = generateSlots(w.startTime, w.endTime, link.slotMinutes).filter(
      (s) => !booked.has(bookedKey(w.date, s.start)),
    );
    if (slots.length === 0) continue;
    const existing = byDate.get(w.date) ?? [];
    byDate.set(w.date, [...existing, ...slots]);
  }

  const dates: AvailableDateDTO[] = [...byDate.entries()]
    .map(([date, slots]) => ({
      date,
      slots: slots
        .slice()
        .sort((a, b) => toMinutes(a.start) - toMinutes(b.start)),
    }))
    .sort((a, b) => (a.date < b.date ? -1 : 1));

  return {
    slug: link.slug,
    slotMinutes: link.slotMinutes,
    organizerName: link.user.name,
    dates,
  };
}

/**
 * Create a booking for a slot on a link. Validates that the requested slot is a real,
 * currently-open slot, then relies on the DB unique constraint to be race-proof.
 */
export async function createBooking(
  slug: string,
  input: BookingInput,
): Promise<BookingConfirmationDTO> {
  const link = await prisma.bookingLink.findUnique({
    where: { slug },
    select: {
      id: true,
      slotMinutes: true,
      windows: {
        where: { date: input.date },
        select: { startTime: true, endTime: true },
      },
    },
  });

  if (!link) throw new NotFoundError("This booking link does not exist.");

  if (isPastDate(input.date)) {
    throw new ConflictError("That date is in the past.");
  }

  // The requested start must be a valid, aligned slot inside one of the day's windows.
  const isValidSlot = link.windows.some((w) =>
    generateSlots(w.startTime, w.endTime, link.slotMinutes).some(
      (s) => s.start === input.startTime,
    ),
  );
  if (!isValidSlot) {
    throw new ConflictError("That time slot is not available for this link.");
  }

  const endTime = fromMinutes(toMinutes(input.startTime) + link.slotMinutes);

  try {
    const booking = await prisma.booking.create({
      data: {
        linkId: link.id,
        date: input.date,
        startTime: input.startTime,
        endTime,
        bookedName: input.name || null,
        bookedEmail: input.email || null,
      },
      select: { id: true, date: true, startTime: true, endTime: true },
    });
    return booking;
  } catch (err) {
    // P2002 = unique constraint violation => the slot was booked by someone else first.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new ConflictError("Sorry, that slot was just booked. Please pick another.");
    }
    throw err;
  }
}

/** All appointments (bookings) across every link owned by the organizer. */
export async function listAppointments(userId: string): Promise<AppointmentDTO[]> {
  const bookings = await prisma.booking.findMany({
    where: { link: { userId } },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
    select: {
      id: true,
      date: true,
      startTime: true,
      endTime: true,
      bookedName: true,
      bookedEmail: true,
      createdAt: true,
      link: { select: { slug: true } },
    },
  });

  return bookings.map((b) => ({
    id: b.id,
    linkSlug: b.link.slug,
    date: b.date,
    startTime: b.startTime,
    endTime: b.endTime,
    bookedName: b.bookedName,
    bookedEmail: b.bookedEmail,
    createdAt: b.createdAt.toISOString(),
    isPast: isPastDate(b.date),
  }));
}

/**
 * Cancel a booking. Ownership is enforced in the query (the booking must belong to a
 * link owned by this user). Cancelling frees the slot again automatically, since
 * availability is computed as windows minus bookings.
 */
export async function cancelBooking(userId: string, bookingId: string): Promise<void> {
  const result = await prisma.booking.deleteMany({
    where: { id: bookingId, link: { userId } },
  });
  if (result.count === 0) {
    throw new NotFoundError("Appointment not found.");
  }
}
