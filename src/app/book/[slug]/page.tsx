import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicBookingData } from "@/lib/services/booking";
import { BookingClient } from "@/components/BookingClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Book a time · Slotly",
};

export default async function BookingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  // Invalid / not-yet-generated links must 404 (never expose a booking UI).
  const data = await getPublicBookingData(slug);
  if (!data) notFound();

  return <BookingClient initialData={data} />;
}
