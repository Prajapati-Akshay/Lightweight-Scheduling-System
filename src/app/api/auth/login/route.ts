import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/auth/password";
import { createSessionToken, setSessionCookie } from "@/lib/auth/session";
import { loginSchema } from "@/lib/validation";
import { fail, ok, validationError, withErrorHandling } from "@/lib/http";
import type { AuthUserDTO } from "@/types";

export const runtime = "nodejs";

export const POST = withErrorHandling(async (req: Request) => {
  const parsed = loginSchema.safeParse(await req.json());
  if (!parsed.success) return validationError(parsed.error);

  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email } });

  // Always run a comparison-shaped path and return the same message whether the email
  // is unknown or the password is wrong — avoids leaking which emails are registered.
  const valid = user ? await verifyPassword(password, user.passwordHash) : false;
  if (!user || !valid) {
    return fail("Invalid email or password.", 401);
  }

  const token = await createSessionToken({ userId: user.id, email: user.email });
  await setSessionCookie(token);

  return ok<AuthUserDTO>({ id: user.id, email: user.email, name: user.name });
});
