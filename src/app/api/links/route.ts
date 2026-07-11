import { requireUser } from "@/lib/auth/current-user";
import { generateLink, listLinks } from "@/lib/services/availability";
import { generateLinkSchema } from "@/lib/validation";
import { created, ok, validationError, withErrorHandling } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function appUrl() {
  return process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
}

// GET /api/links — all of the organizer's links with usage stats.
export const GET = withErrorHandling(async () => {
  const user = await requireUser();
  const links = await listLinks(user.id, appUrl());
  return ok(links);
});

// POST /api/links — generate a shareable link from current availability.
// Accepts an optional slotMinutes (15/30/45/60), defaulting to 30.
export const POST = withErrorHandling(async (req: Request) => {
  const user = await requireUser();

  const raw = await req.text();
  const parsed = generateLinkSchema.safeParse(raw ? JSON.parse(raw) : {});
  if (!parsed.success) return validationError(parsed.error);

  const link = await generateLink(user.id, appUrl(), parsed.data.slotMinutes);
  return created(link);
});
