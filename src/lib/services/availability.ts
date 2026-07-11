import { prisma } from "@/lib/prisma";
import { generateSlug } from "@/lib/slug";
import { toMinutes } from "@/lib/time";
import { ConflictError, ValidationFailedError } from "@/lib/errors";
import type { AvailabilityInput } from "@/lib/validation";
import type { AvailabilityDTO, GeneratedLinkDTO, LinkSummaryDTO } from "@/types";

/**
 * Persist one availability window for the organizer.
 * Rejects windows that overlap an existing one on the same date — overlapping
 * windows would otherwise produce duplicate/misaligned slots on the booking page.
 */
export async function saveAvailability(
  userId: string,
  input: AvailabilityInput,
): Promise<AvailabilityDTO> {
  const newStart = toMinutes(input.startTime);
  const newEnd = toMinutes(input.endTime);

  const sameDay = await prisma.availabilitySlot.findMany({
    where: { userId, date: input.date },
    select: { startTime: true, endTime: true },
  });

  const overlaps = sameDay.some((w) => {
    const s = toMinutes(w.startTime);
    const e = toMinutes(w.endTime);
    // half-open [start, end) overlap test
    return newStart < e && s < newEnd;
  });
  if (overlaps) {
    throw new ValidationFailedError("This window overlaps an existing one for that date.", {
      startTime: "Overlaps an existing window on this date.",
    });
  }

  const slot = await prisma.availabilitySlot.create({
    data: {
      userId,
      date: input.date,
      startTime: input.startTime,
      endTime: input.endTime,
    },
    select: { id: true, date: true, startTime: true, endTime: true },
  });

  return slot;
}

function buildUrl(appUrl: string, slug: string) {
  return `${appUrl.replace(/\/$/, "")}/book/${slug}`;
}

/**
 * Generate a shareable booking link by snapshotting the organizer's *current*
 * availability into the link. Snapshotting decouples shared links from later edits.
 */
export async function generateLink(
  userId: string,
  appUrl: string,
  slotMinutes = 30,
): Promise<GeneratedLinkDTO> {
  const windows = await prisma.availabilitySlot.findMany({
    where: { userId },
    select: { date: true, startTime: true, endTime: true },
    orderBy: [{ date: "asc" }, { startTime: "asc" }],
  });

  if (windows.length === 0) {
    throw new ConflictError("Add at least one availability window before generating a link.");
  }

  const slug = generateSlug();
  const link = await prisma.bookingLink.create({
    data: {
      slug,
      userId,
      slotMinutes,
      windows: {
        create: windows.map((w) => ({
          date: w.date,
          startTime: w.startTime,
          endTime: w.endTime,
        })),
      },
    },
    select: { slug: true, _count: { select: { windows: true } } },
  });

  return {
    slug: link.slug,
    url: buildUrl(appUrl, link.slug),
    windowCount: link._count.windows,
  };
}

/** All booking links owned by the organizer, with usage stats. */
export async function listLinks(
  userId: string,
  appUrl: string,
): Promise<LinkSummaryDTO[]> {
  const links = await prisma.bookingLink.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    select: {
      slug: true,
      slotMinutes: true,
      createdAt: true,
      _count: { select: { windows: true, bookings: true } },
    },
  });

  return links.map((l) => ({
    slug: l.slug,
    url: buildUrl(appUrl, l.slug),
    slotMinutes: l.slotMinutes,
    windowCount: l._count.windows,
    bookingCount: l._count.bookings,
    createdAt: l.createdAt.toISOString(),
  }));
}
