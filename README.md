# EcoEV

**Certified second-life EV batteries — trust infrastructure for India's battery afterlife.**

EcoEV is a marketplace for retired EV battery packs. Sellers submit used packs through a buyback flow; each pack passes through a 6-stage grading pipeline (with an AI-assisted preliminary read from **PunarShakti**, our companion grading service) before a hub operator issues a final grade, certificate, and warranty. Certified packs are then listed for buyers seeking stationary storage — solar/telecom backup, home & commercial backup, or low-cycle applications — closing the loop before packs go to material recovery.

## Table of contents

- [How it works](#how-it-works)
- [Features](#features)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Scripts](#scripts)
- [The PunarShakti grading service](#the-punarshakti-grading-service)
- [Data model](#data-model)
- [Roles & access](#roles--access)

## How it works

1. **Sell** — an owner submits a buyback request for a pack (`/sell`).
2. **Grade** — the pack moves through six inspection stages, from visual/mechanical checks to thermal imaging under load:

   | Stage | Name | What it checks |
   |---|---|---|
   | 1 | Visual & Mechanical | Casing, terminals, busbars — swelling, corrosion, damage |
   | 2 | BMS & Usage History | Charge-cycle count, fault history, depth-of-discharge |
   | 3 | Insulation & Leakage | HV insulation resistance and leakage current |
   | 4 | Capacity Test C/3 | True remaining capacity vs. original rated kWh |
   | 5 | Impedance Spectroscopy | Internal resistance drift, cell imbalance |
   | 6 | Thermal Ramp & Imaging | Hotspots or uneven cell temperatures under load |

   PunarShakti can offer a preliminary electrical and/or thermal read to assist the operator, but the grade a pack ships with is always a manual decision (`/api/buyback/[id]`).
3. **Certify** — capacity retention determines the grade:

   | Grade | Capacity retained | Typical use |
   |---|---|---|
   | A | ≥ 80% | Solar / telecom backup storage |
   | B | 65–79% | Home & commercial backup storage |
   | C | 50–64% | Low-cycle stationary storage, streetlights |
   | Scrap | < 50% | Material recovery & recycling |

   A certified pack gets a PDF certificate (with QR code) and a warranty in months/cycles.
4. **List & sell** — certified packs appear on the marketplace (`/marketplace`) with full grading history, chemistry (LFP/NMC), and recommended use. Buyers add to cart, check out, and message sellers directly.

## Features

- **Marketplace** — browse, filter, and view certified packs with full grading provenance.
- **Buyback intake** — sellers submit packs for grading and track request status.
- **AI-assisted grading** — optional PunarShakti electrical/thermal preliminary read, always advisory-only.
- **Certification** — PDF certificates with embedded QR codes for each graded pack.
- **Cart & checkout** — standard buyer purchase flow with purchase requests.
- **Chat** — real-time conversations between buyers and sellers.
- **Notifications** — in-app notifications for orders, requests, and messages.
- **Admin dashboard** — hub operators manage users, packs, orders, and chat from `/dashboard`.
- **Auth** — Firebase Authentication on the client, verified server-side with Firebase Admin.

## Tech stack

- **Framework**: [Next.js 16](https://nextjs.org) (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS 4, Framer Motion
- **Database**: MongoDB via Mongoose
- **Auth**: Firebase Authentication (client) + Firebase Admin (server)
- **Storage**: Cloudinary (pack images)
- **Documents**: `@react-pdf/renderer` for certificates, `qrcode` for embedded QR codes
- **Charts**: Recharts
- **Validation**: Zod
- **AI grading microservice**: Python, FastAPI, XGBoost, PyTorch/torchvision — see [`ai-service/`](ai-service/README.md)

> **Note:** this repo runs on a Next.js build that may include breaking changes ahead of your training data. Before writing framework-facing code, check the local docs in `node_modules/next/dist/docs/` — see `AGENTS.md`.

## Project structure

```
app/
  page.tsx              Landing page
  sign-in/, sign-up/     Auth pages
  marketplace/           Browse & pack detail (marketplace/[packId])
  sell/                  Buyback submission + sell/requests (status tracking)
  cart/, orders/         Buyer checkout flow
  profile/               Account settings
  health-score/          Pack health explainer
  dashboard/             Hub operator admin area (packs, orders, users, chat)
  api/                   REST routes: battery-packs, buyback, cart, chat,
                          marketplace, notifications, purchase-requests,
                          upload, users, health

components/
  auth/, cart/, certificate/, chat/, dashboard/, layout/, marketplace/,
  motion/, ui/

lib/
  mongodb.ts             DB connection
  firebase/               Client + admin SDK setup
  auth/                   Auth context & helpers
  grading.ts              Grading stages, grade thresholds, grade copy
  aiGrading.ts             PunarShakti client
  buyback.ts, cart/, chat.ts, chat/, notifications.ts,
  purchaseRequests.ts, certificate/, packId.ts, env.ts, utils.ts

models/                  Mongoose schemas: User, BatteryPack, BuyBackRequest,
                          PurchaseRequest, Cart, Conversation, ChatMessage,
                          Notification

scripts/
  seed.ts                 Seeds sample certified battery packs
  promote-admin.ts        Promotes a user to hub_operator (single-admin)

ai-service/               Standalone FastAPI grading microservice (see below)
```

## Getting started

**Prerequisites**: Node.js 20+, a MongoDB connection string, a Firebase project. Optionally, a running instance of the [PunarShakti AI service](#the-punarshakti-grading-service) for AI-assisted grading.

```bash
npm install
cp .env.example .env      # fill in the values — see below
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To seed sample battery packs and promote yourself to admin:

```bash
npm run seed
npm run promote-admin -- you@example.com   # sign in at least once first
```

## Environment variables

Copy `.env.example` to `.env` and fill in:

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection string |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase client config (public) |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase client config (public) |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase client config (public) |
| `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET` | Firebase client config (public) |
| `NEXT_PUBLIC_FIREBASE_MSG_SENDER_ID` | Firebase client config (public) |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase client config (public) |
| `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID` | Firebase client config (public) |
| `FIREBASE_SERVICE_ACCOUNT` | Server-only — full service account JSON, single-quoted, one line |
| `CLOUDINARY_CLOUD_NAME` | Server-only — Cloudinary account for pack image uploads |
| `CLOUDINARY_API_KEY` | Server-only |
| `CLOUDINARY_API_SECRET` | Server-only |
| `PUNARSHAKTI_API_URL` | Optional — PunarShakti service URL. Defaults to `http://localhost:8000` in dev, a hosted instance in production |

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |
| `npm run seed` | Seed sample certified battery packs into MongoDB |
| `npm run promote-admin -- <email>` | Promote a user (must have signed in once) to the single `hub_operator` admin, demoting any prior admin |

## The PunarShakti grading service

`ai-service/` is a standalone Python/FastAPI microservice that provides a **preliminary AI assessment** of battery condition — it is not a certification, and it never auto-applies a grade. Final grading always remains a hub-operator decision.

It offers two branches:

- **Electrical/telemetry** (XGBoost) — trained on 18650 lab cells (NASA PCoE dataset), not real EV packs. Fields are optional; missing readings are imputed.
- **Thermal image** (ResNet-18, prototype) — trained only on synthetic thermal patterns (no real battery data exists yet), flagged `is_synthetic_model: true` on every response, and treated as advisory-only — it never gates or blocks the intake flow.

Run it locally:

```bash
cd ai-service
python -m venv .venv
.venv\Scripts\activate        # Windows
# source .venv/bin/activate   # macOS/Linux
pip install -r requirements.txt
cp .env.example .env
uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000
```

- Health check: `http://localhost:8000/health`
- Interactive docs: `http://localhost:8000/docs`

The Next.js app reaches it server-side via `PUNARSHAKTI_API_URL`. See [`ai-service/README.md`](ai-service/README.md) for full endpoint documentation and limitations.

## Data model

Mongoose collections (`models/`):

- **User** — `firebaseUid`, `email`, `name`, `role` (`buyer` | `seller` | `hub_operator`), `phone`, `address`, `avatarUrl`
- **BatteryPack** — `packId`, `chemistry` (`LFP` | `NMC`), capacity fields, `grade` (`A` | `B` | `C` | `Scrap`), `recommendedUse`, warranty, `priceInr`, `originalOwnerType`, `gradingStages` (6-stage results), `hubLocation`, `certifiedDate`, `status` (`listed` | `sold` | `in_grading`)
- **BuyBackRequest**, **PurchaseRequest** — intake and purchase workflow state
- **Cart** — buyer's active cart
- **Conversation**, **ChatMessage** — buyer/seller messaging
- **Notification** — in-app notifications

## Roles & access

- **buyer** — browse marketplace, purchase, chat, manage orders
- **seller** — submit buyback requests, track grading status, chat with buyers
- **hub_operator** — admin. Manages grading, certifies packs, and administers users/orders/chat from `/dashboard`. Enforced as a single account via `promote-admin`.
