import { createBooking, getPublicBookingData } from "@/lib/services/booking";
import { bookingSchema } from "@/lib/validation";
import { created, fail, ok, validationError, withErrorHandling } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Next 16: dynamic route params are async (a Promise).
interface RouteContext {
  params: Promise<{ slug: string }>;
}

// GET /api/book/[slug] — public availability (future dates + open slots) for a link.
// Unknown slug -> 404 so invalid links never expose a booking UI.
export const GET = withErrorHandling(
  async (_req: Request, { params }: RouteContext) => {
    const { slug } = await params;
    const data = await getPublicBookingData(slug);
    if (!data) return fail("This booking link does not exist.", 404);
    return ok(data);
  },
);

// POST /api/book/[slug] — create a booking for a slot on this link.
export const POST = withErrorHandling(
  async (req: Request, { params }: RouteContext) => {
    const { slug } = await params;
    const parsed = bookingSchema.safeParse(await req.json());
    if (!parsed.success) return validationError(parsed.error);

    const booking = await createBooking(slug, parsed.data);
    return created(booking);
  },
);
