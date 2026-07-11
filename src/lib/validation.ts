import { z } from "zod";
import { isPastDate, isValidDateString, isValidTimeString, toMinutes } from "./time";

// Shared Zod schemas — imported by BOTH the client (pre-submit validation) and the
// server (authoritative validation in route handlers). Single source of truth.

const dateString = z
  .string()
  .refine(isValidDateString, "Please provide a valid date (YYYY-MM-DD).");

const timeString = z
  .string()
  .refine(isValidTimeString, "Please provide a valid time (HH:mm, 24-hour).");

const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Email is required.")
  .email("Please enter a valid email address.")
  .max(254);

const password = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password is too long.");

export const signupSchema = z.object({
  name: z.string().trim().max(80, "Name is too long.").optional().or(z.literal("")),
  email,
  password,
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required.").max(128),
});

/** Organizer defines one availability window: date + start + end. */
export const availabilitySchema = z
  .object({
    date: dateString,
    startTime: timeString,
    endTime: timeString,
  })
  .refine((v) => toMinutes(v.startTime) < toMinutes(v.endTime), {
    message: "End time must be after start time.",
    path: ["endTime"],
  })
  .refine((v) => !isPastDate(v.date), {
    message: "Date cannot be in the past.",
    path: ["date"],
  });

/** Allowed slot granularities (minutes) when generating a link. */
export const SLOT_MINUTES_OPTIONS = [15, 30, 45, 60] as const;

export const generateLinkSchema = z.object({
  slotMinutes: z
    .number()
    .int()
    .refine((n) => (SLOT_MINUTES_OPTIONS as readonly number[]).includes(n), {
      message: "Pick a valid slot length.",
    })
    .default(30),
});

/** A visitor books one slot on a link. */
export const bookingSchema = z.object({
  date: dateString,
  startTime: timeString,
  name: z.string().trim().max(80).optional().or(z.literal("")),
  email: z.string().trim().toLowerCase().email("Enter a valid email.").max(254).optional().or(z.literal("")),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type AvailabilityInput = z.infer<typeof availabilitySchema>;
export type GenerateLinkInput = z.infer<typeof generateLinkSchema>;
export type BookingInput = z.infer<typeof bookingSchema>;

/**
 * Flatten a ZodError into a { field: message } map for form display.
 */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
