"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Field } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";
import { Spinner } from "@/components/ui/Spinner";
import { apiFetch, ApiError } from "@/lib/api-client";
import { loginSchema, signupSchema } from "@/lib/validation";
import type { AuthUserDTO } from "@/types";

type Mode = "login" | "signup";

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const isSignup = mode === "signup";

  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function update(field: keyof typeof values, value: string) {
    setValues((v) => ({ ...v, [field]: value }));
    if (errors[field]) setErrors((e) => ({ ...e, [field]: "" }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    // Client-side validation (mirrors the server's Zod schema).
    const schema = isSignup ? signupSchema : loginSchema;
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      const fieldErrs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".");
        if (!fieldErrs[key]) fieldErrs[key] = issue.message;
      }
      setErrors(fieldErrs);
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch<AuthUserDTO>(`/api/auth/${mode}`, {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) setErrors(err.fields);
        setFormError(err.fields ? null : err.message);
      } else {
        setFormError("Unexpected error. Please try again.");
      }
      setSubmitting(false);
    }
  }

  return (
    <div className="card w-full max-w-md p-8">
      <div className="mb-6 text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-display text-lg font-bold text-brand-700"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-600 text-white shadow-glow">
            S
          </span>
          Slotly
        </Link>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          {isSignup ? "Create your account" : "Welcome back"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {isSignup
            ? "Start sharing your availability in minutes."
            : "Sign in to manage your availability."}
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {formError ? <Alert variant="error">{formError}</Alert> : null}

        {isSignup ? (
          <Field
            label="Name"
            name="name"
            autoComplete="name"
            placeholder="Ada Lovelace"
            value={values.name}
            error={errors.name}
            onChange={(e) => update("name", e.target.value)}
          />
        ) : null}

        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          error={errors.email}
          onChange={(e) => update("email", e.target.value)}
        />

        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete={isSignup ? "new-password" : "current-password"}
          placeholder="••••••••"
          value={values.password}
          error={errors.password}
          hint={isSignup ? "At least 8 characters." : undefined}
          onChange={(e) => update("password", e.target.value)}
        />

        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? <Spinner /> : null}
          {isSignup ? "Create account" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        {isSignup ? (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-brand-700 hover:underline">
              Sign in
            </Link>
          </>
        ) : (
          <>
            New to Slotly?{" "}
            <Link href="/signup" className="font-semibold text-brand-700 hover:underline">
              Create an account
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
