import bcrypt from "bcryptjs";

// bcryptjs is pure-JS (no native build step) — convenient on Windows and in
// serverless. Cost factor 10 is a sensible default for interactive logins.
const COST = 10;

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, COST);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
