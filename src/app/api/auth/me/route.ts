import { getCurrentUser } from "@/lib/auth/current-user";
import { fail, ok, withErrorHandling } from "@/lib/http";
import type { AuthUserDTO } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withErrorHandling(async () => {
  const user = await getCurrentUser();
  if (!user) return fail("Not authenticated.", 401);
  return ok<AuthUserDTO>(user);
});
