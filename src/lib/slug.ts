import { randomBytes } from "crypto";

// URL-safe, unguessable slug for public booking links. Using a random token (not a
// sequential id) means links can't be enumerated by guessing.
const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789"; // no ambiguous chars (0/o/1/l)

export function generateSlug(length = 10): string {
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return out;
}
