import { requireUser } from "@/lib/auth/current-user";
import { listAppointments } from "@/lib/services/booking";
import { ok, withErrorHandling } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/appointments — every booking across the organizer's links.
export const GET = withErrorHandling(async () => {
  const user = await requireUser();
  const appointments = await listAppointments(user.id);
  return ok(appointments);
});
