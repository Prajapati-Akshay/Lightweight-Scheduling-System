import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session";
import { AuthForm } from "@/components/AuthForm";

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  if (await getSession()) redirect("/dashboard");
  return (
    <main className="bg-aurora flex min-h-screen items-center justify-center px-6 py-12">
      <AuthForm mode="signup" />
    </main>
  );
}
