import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center px-6 text-center">
      <div className="max-w-md">
        <p className="text-6xl font-bold text-brand-600">404</p>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Page not found</h1>
        <p className="mt-2 text-slate-600">
          The page you&apos;re looking for doesn&apos;t exist.
        </p>
        <Link href="/" className="btn-secondary mt-6">
          Go home
        </Link>
      </div>
    </main>
  );
}
