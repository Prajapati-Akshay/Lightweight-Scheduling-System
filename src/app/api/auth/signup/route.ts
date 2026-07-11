import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import { createSessionToken, setSessionCookie } from "@/lib/auth/session";
import { signupSchema } from "@/lib/validation";
import { created, fail, validationError, withErrorHandling } from "@/lib/http";
import type { AuthUserDTO } from "@/types";

export const runtime = "nodejs";

export const POST = withErrorHandling(async (req: Request) => {
  const parsed = signupSchema.safeParse(await req.json());
  if (!parsed.success) return validationError(parsed.error);

  const { email, password, name } = parsed.data;
  const passwordHash = await hashPassword(password);

  try {
    const user = await prisma.user.create({
      data: { email, passwordHash, name: name || null },
      select: { id: true, email: true, name: true },
    });

    const token = await createSessionToken({ userId: user.id, email: user.email });
    await setSessionCookie(token);

    return created<AuthUserDTO>(user);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return fail("An account with this email already exists.", 409, {
        email: "This email is already registered.",
      });
    }
    throw err;
  }
});
