import { requireUser } from "@/lib/auth/current-user";
import { saveAvailability } from "@/lib/services/availability";
import { availabilitySchema } from "@/lib/validation";
import { created, validationError, withErrorHandling } from "@/lib/http";

export const runtime = "nodejs";

// POST /api/availability — save one availability window for the signed-in organizer.
// Returns the saved window; the client keeps this in local state (no GET endpoint by
// design, so a page refresh clears the list while the data remains in the system).
export const POST = withErrorHandling(async (req: Request) => {
  const user = await requireUser();

  const parsed = availabilitySchema.safeParse(await req.json());
  if (!parsed.success) return validationError(parsed.error);

  const slot = await saveAvailability(user.id, parsed.data);
  return created(slot);
});
