import { requireUser } from "@/lib/auth/current-user";
import { cancelBooking } from "@/lib/services/booking";
import { ok, withErrorHandling } from "@/lib/http";

export const runtime = "nodejs";

// Next 16: dynamic route params are async (a Promise).
interface RouteContext {
  params: Promise<{ id: string }>;
}

// DELETE /api/appointments/[id] — cancel a booking (frees the slot again).
// Ownership is enforced in the service query.
export const DELETE = withErrorHandling(
  async (_req: Request, { params }: RouteContext) => {
    const user = await requireUser();
    const { id } = await params;
    await cancelBooking(user.id, id);
    return ok({ ok: true });
  },
);
