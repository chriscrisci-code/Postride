# Postride

A **ride marketplace** — not an on-demand dispatch service.

Riders post trips in advance. Drivers browse available rides and choose what to accept. Pricing is objective. Users stay anonymous until they mutually favorite each other.

## Core philosophy

| Postride | Uber / Lyft-style |
| --- | --- |
| Rider posts a listing | Rider requests now |
| Driver searches & chooses | Platform dispatches |
| Transparent fare engine | Opaque / surge-heavy |
| Anonymous until mutual favorites | Identity upfront |
| Planning ahead is rewarded | Last-minute default |

## Stack

- **Next.js 16** (App Router) + TypeScript + Tailwind
- **Prisma** + PostgreSQL
- **Zod** for request validation

## MVP domains (mapped)

1. Auth — `User`, `Session`, `VerificationCode`
2. Driver verification — `DriverProfile`, `Document`
3. Vehicle verification — `Vehicle`, `Document`
4. Rider posting — `RidePost`
5. Driver marketplace — `src/lib/marketplace.ts` (radius, center, sort, filters; no algorithmic hiding)
6. Sorting & filtering — driver-controlled only
7. Anonymity — `src/lib/anonymity.ts` + mutual `Favorite`
8. Acceptance / reservation — `src/lib/ride-lifecycle.ts`
9. Mutual favorites — `Favorite` (identity reveal when both sides favorite)
10. Fare engine — `src/lib/fare.ts` (distance, time, fuel; platform fee split)
11. Payments — `Payment` (held → captured / refunded)
12. Navigation lifecycle — statuses on `RidePost`
13. Live tracking — `trackingEnabled` only after `DRIVER_EN_ROUTE`
14. Ratings — `Rating`
15. Admin — `/admin/*` + `AdminAction` audit log
16. Trip planner — `TripPlan` / `TripPlanLeg` / `RideAdjustmentOffer` + `src/lib/trip-planner.ts`
17. Driver trip offers — `RideOffer` / `SeatClaim` + `src/lib/ride-offers.ts` (meet at departure vs pick me up)
18. Notifications + background match — `Notification` / `MatchProposal` + `src/lib/matching.ts` + `src/lib/inbox-store.tsx`
19. Preferred (mutual favorites notify-first) — `src/lib/preferred.ts`

## App routes

| Path | Role |
| --- | --- |
| `/` | Landing |
| `/notifications` | In-app alerts |
| `/preferred` | Favorite / preferred people |
| `/rider` | Rider ride requests |
| `/rider/trips` | Browse driver-offered seats |
| `/rider/trips/[id]` | Claim seat (meet vs pick me up) |
| `/rider/rides/new` | Post a ride request (triggers background match) |
| `/rider/matches` | Shared-trip invites (after driver accepts) |
| `/driver/marketplace` | Browse rider requests |
| `/driver/offers` | Driver’s posted trips |
| `/driver/offers/new` | Post seats (airport corridor presets) |
| `/driver/offers/[id]` | Manage claims + door-pickup stop order |
| `/driver/matches` | Match proposals (driver chooses first) |
| `/driver/planner` | Multi-day planner (≤8h per day) |
| `/admin` | Approvals, rides, payouts |
| `/auth/login` · `/auth/signup` | Auth shells |

### Matching & preferred (this branch)

- Rider posts → background job finds driver offers (corridor/time/seats)
- **Driver notified first** (preferred pairs tagged / sorted first)
- Driver accepts → **rider invited**
- Both opt in; never dispatch
- Status changes emit in-app notifications (Alerts bell)
- Planner is multi-day; each day still capped at 8 hours

### Auth, payments & driver gating

- Rider signup → add **card** (Stripe Customer demo) → rider app
- Driver area locked until **Become a driver?** → onboarding
- Onboarding order: docs (incl. **passenger liability** insurance) → background → admin review → **bank / Stripe Connect** → LIVE
- Bank is **not** collected before background clear / approval
- Rider card ≠ driver payout account

UI currently uses demo data so you can explore flows before wiring a database.

## Setup

1. Install dependencies (Node.js 20+):

```bash
npm install
```

2. Configure the database in `.env`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/postride?schema=public"
```

3. Push the schema:

```bash
npx prisma db push
npx prisma generate
```

4. Run the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project layout

```
prisma/schema.prisma     # Full MVP data model
src/lib/fare.ts          # Objective fare calculation
src/lib/marketplace.ts   # Search, filter, sort (no ranking algo)
src/lib/anonymity.ts     # Identity reveal rules
src/lib/ride-lifecycle.ts# Accept → en route → complete + tracking gates
src/app/rider|driver|admin
```

## Suggested build order next

1. Real auth (email/phone OTP) + sessions  
2. Persist ride posts + marketplace queries against Postgres  
3. Atomic ride reservation (transaction / row lock)  
4. Document uploads (S3-compatible) + admin approval APIs  
5. Maps (geocoding, distance/ETA, live location)  
6. Stripe Connect (hold / capture / payout / refund)  
7. Native mobile client when marketplace flows are solid  

## Design note

Postride is a marketplace for **planned** trips. Encourage riders to post early; never bury last-minute rides — just surface advance-posting as a positive signal in the UI.
