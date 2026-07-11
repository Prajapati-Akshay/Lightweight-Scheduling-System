# Slotly

A lightweight Calendly-style scheduling system: organizers share their availability,
generate a link, and visitors book **conflict-free** time slots.

Built with **Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + Prisma**.
Runs locally on **SQLite** with zero external setup, and is **PostgreSQL-ready** for production.

---

## Features (mapped to requirements)

### 1. Organizer availability
- Calendar date picker → pick a date, set **start** and **end** time, **Save**.
- Save calls `POST /api/availability`; the returned window is shown in a list.
- **The list is client-only** — there is no GET endpoint for it, so a page refresh
  clears the list while the data stays saved in the system (used later for links).
- **Generate link** snapshots the current saved availability into a shareable,
  unguessable URL (`/book/<slug>`).

### 2. Public booking link
- Opening a valid link shows a calendar of **future available dates** only.
- Selecting a date reveals open times as **chips**, from start→end at the slot size.
- Selecting a time + **Book** creates a booking via `POST /api/book/<slug>`.
- A booked slot **disappears** for that link on the next visit; **other links keep it**.
- **Invalid / not-yet-generated links return a 404 page.**

### Conflict-free guarantees
- `Booking` has a DB-level `@@unique([linkId, date, startTime])` — even under
  concurrent requests, the second booking of the same slot is rejected (→ `409`),
  not silently double-booked.
- The server independently re-validates that the requested slot is a real, aligned,
  currently-open slot before inserting (never trusts the client).

### Extra functionality (beyond the brief)
- **Appointments view** — the organizer sees every booking across all their links,
  split into Upcoming / Past, with the visitor's name/email.
- **Cancel appointment** — cancelling frees the slot again (it reopens for booking).
- **Links list** — all generated links with usage stats (windows captured, bookings,
  created date, copy/open).
- **Configurable slot length** — 15 / 30 / 45 / 60-minute slots chosen at link creation.
- **Dashboard stats**, tabbed UI, toast notifications, and full responsive design.
- Polished visual system: Inter + Sora fonts, refined indigo palette, layered shadows,
  large radii, ambient gradient backgrounds.

---

## Getting started

**Prerequisite:** Node.js 18+ (tested on Node 20). No database server needed — local
dev uses SQLite (a single file, `prisma/dev.db`).

```bash
npm install            # installs deps + generates the Prisma client
npm run db:push        # creates the SQLite schema
npm run dev            # http://localhost:3000
```

A ready-to-use `.env` is included (SQLite + a dev auth secret). For production, set a
strong `AUTH_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

### Try it
1. **Sign up** → land on the **dashboard**.
2. **Availability** tab → pick a date, set start/end time, **Save** → add another.
3. Choose a **slot length** → **Generate link** → copy it (see it in the **Links** tab).
4. Open the link in **another browser / incognito** → pick a date → pick a time → **Book**.
5. Reload the link → the booked slot is **gone**. Your **Appointments** tab shows who booked.
6. A different generated link keeps that same time **available**.

### Using PostgreSQL instead (optional, production)
1. In `prisma/schema.prisma`, set `provider = "postgresql"` in the `datasource` block.
2. Put your Postgres connection string in `.env` as `DATABASE_URL`
   (a `docker-compose.yml` for a local Postgres is included, or use a free
   [Neon](https://neon.tech) database).
3. `npm run db:migrate && npm run dev`

---

## Scripts
| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | `prisma generate` + production build |
| `npm run start` | Run the production build |
| `npm run db:migrate` | Create/apply DB migrations |
| `npm run db:push` | Push schema without migration history |
| `npm run db:studio` | Browse data in Prisma Studio |
| `npm run typecheck` | `tsc --noEmit` |

---

## Architecture

```
src/
  app/
    page.tsx                     Landing (redirects to /dashboard when signed in)
    (auth)/login|signup/         Auth pages (guarded)
    dashboard/                   Organizer UI (server-guarded)
    book/[slug]/                 Public booking page + route-level not-found (404)
    api/
      auth/{signup,login,logout,me}/
      availability/              POST — save one window
      links/                     GET list (+stats) · POST generate (snapshot, slotMinutes)
      appointments/             GET list · [id] DELETE cancel (reopens slot)
      book/[slug]/               GET open slots · POST create booking
  components/
    Calendar, AuthForm, BookingClient, DashboardClient
    dashboard/                   AvailabilityPanel · LinksPanel · AppointmentsPanel
    ui/                          Field · Alert · Spinner · Toast
  lib/
    prisma.ts                    Singleton client (avoids pool exhaustion)
    validation.ts                Zod schemas shared by client + server
    time.ts                      Timezone-free slot math
    auth/                        bcrypt hashing + JWT (jose) httpOnly-cookie sessions
    services/                    Availability + booking domain logic (thin routes)
    http.ts / errors.ts          Uniform { data } / { error } envelopes + status mapping
  types/                         Shared DTOs
prisma/schema.prisma             Data model
```

### Key design decisions
- **Dates as `YYYY-MM-DD`, times as `HH:mm`.** All slot math is string/integer based —
  no `Date`/timezone ambiguity about which day a slot belongs to.
- **Links snapshot availability.** Editing availability later never mutates links you
  already shared — public pages stay stable and predictable.
- **Validation in one place.** The same Zod schemas run on the client (instant feedback)
  and on the server (authoritative). The client is never trusted.
- **Stateless sessions.** Signed JWT in an httpOnly, SameSite cookie → horizontal scaling
  with no shared session store.

### Performance & scaling
- Indexes on `booking_links.userId`, `link_windows.(linkId, date)`,
  `bookings.(linkId, date)` keep lookups fast as data grows.
- `@@unique([linkId, date, startTime])` makes booking correctness a DB invariant
  rather than an application-level race check.
- Prisma client singleton prevents connection-pool exhaustion under load.
- Booking pages are `force-dynamic` (always fresh availability); everything else that
  can be static is.
- Next steps for larger scale: add `jti`/token-version for instant session revocation,
  rate-limit auth + booking endpoints, and paginate/window very large availability sets.

---

## Security notes
- Passwords hashed with bcrypt; login returns an identical error for unknown-email and
  wrong-password (no account enumeration).
- Booking slugs are random (non-sequential) so links can't be enumerated.
- Auth cookie is `httpOnly` + `SameSite=Lax` (+ `Secure` in production).
- All write endpoints validate input server-side and scope data to the signed-in user.
