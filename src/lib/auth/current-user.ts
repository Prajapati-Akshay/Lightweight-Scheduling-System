import { prisma } from "@/lib/prisma";
import { UnauthorizedError } from "@/lib/errors";
import { getSession } from "./session";

export interface CurrentUser {
  id: string;
  email: string;
  name: string | null;
}

/** Returns the authenticated user (from DB) or null. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await getSession();
  if (!session) return null;
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true },
  });
  return user;
}

/** Use inside API route handlers that require auth. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthorizedError();
  return user;
}
