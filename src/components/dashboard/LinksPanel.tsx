"use client";

import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import type { LinkSummaryDTO } from "@/types";

function formatCreated(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(iso));
}

export function LinksPanel({
  links,
  loading,
}: {
  links: LinkSummaryDTO[];
  loading: boolean;
}) {
  const { toast } = useToast();

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied to clipboard", "success");
    } catch {
      toast("Copy failed — select the text manually.", "error");
    }
  }

  if (loading) {
    return (
      <div className="card flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
        <Spinner className="text-brand-600" /> Loading links…
      </div>
    );
  }

  if (links.length === 0) {
    return (
      <div className="card p-12 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-2xl">
          🔗
        </div>
        <p className="text-base font-semibold text-slate-900">No links yet</p>
        <p className="mt-1 text-sm text-slate-500">
          Add availability and generate a link in the{" "}
          <span className="font-semibold">Availability</span> tab.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {links.map((link) => (
        <div key={link.slug} className="card p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="badge-brand">{link.slotMinutes}m slots</span>
            <span className="badge-slate">
              {link.windowCount} {link.windowCount === 1 ? "window" : "windows"}
            </span>
            <span
              className={link.bookingCount > 0 ? "badge-emerald" : "badge-slate"}
            >
              {link.bookingCount} booked
            </span>
            <span className="ml-auto text-xs text-slate-400">
              Created {formatCreated(link.createdAt)}
            </span>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <input
              readOnly
              value={link.url}
              onFocus={(e) => e.currentTarget.select()}
              className="input flex-1 text-xs"
            />
            <button
              onClick={() => copy(link.url)}
              className="btn-secondary btn-sm shrink-0"
            >
              Copy
            </button>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost btn-sm shrink-0"
            >
              Open
            </a>
          </div>
        </div>
      ))}
    </div>
  );
}
