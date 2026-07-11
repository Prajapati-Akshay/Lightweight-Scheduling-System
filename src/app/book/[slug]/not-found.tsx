import Link from "next/link";

export default function BookingNotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 text-center">
      <div className="max-w-md">
        <p className="text-6xl font-bold text-brand-600">404</p>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          This booking link doesn&apos;t exist
        </h1>
        <p className="mt-2 text-slate-600">
          The link may be mistyped, or it hasn&apos;t been generated yet. Please check
          with the person who shared it.
        </p>
        <Link href="/" className="btn-secondary mt-6">
          Go to Slotly
        </Link>
      </div>
    </main>
  );
}
