import { clearSessionCookie } from "@/lib/auth/session";
import { ok, withErrorHandling } from "@/lib/http";

export const runtime = "nodejs";

export const POST = withErrorHandling(async () => {
  await clearSessionCookie();
  return ok({ ok: true });
});
