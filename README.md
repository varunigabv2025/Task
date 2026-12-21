# Prowider — Lead Generation & Automatic Distribution System

Book My Packers internship assessment · Next.js App Router, TypeScript, Tailwind, Route Handlers, Zod, Prisma and PostgreSQL.

## Quick start

Use Node 22 and an empty PostgreSQL database. Copy `.env.example` to `.env`. Set DATABASE_URL to a PostgreSQL connection URI. Generate ADMIN_KEY and WEBHOOK_SECRET independently with `openssl rand -hex 32` twice. Keep these server-side. Export the variables in your shell for the test runner.

```sh
npm install
npx prisma migrate deploy
npm run seed
npm run dev
```

Open [the enquiry form](http://localhost:3000/request-service). For production use `npm run build` then `npm start`. Seeding twice preserves quota, activity and rotation.

## Reviewer walkthrough

Use fictional data only. The owner should provide the temporary ADMIN_KEY privately, then rotate it after review. Never share the database URL or webhook secret. Sign in on /dashboard or /test-tools. Both use the same server-checked, signed, HttpOnly, SameSite Strict cookie, secure in production and valid for one hour. Sign out when finished.

1. Open /dashboard and select Provider 1. In another tab submit a Service 1 request. The lead appears after the next three-second poll. Select any provider to search, filter by service or page through five rows at a time.
2. On /test-tools choose Service 2 and generate 20 requests. With fresh quotas expect 10 matches and 10 pending because Provider 5 is mandatory. Check reasons and the remaining quotas.
3. Select Provider 5 and simulate success. Retry a pending lead. Replay the payment and check that quota stays at nine. Failed and invalid simulations leave quota untouched.
4. Enable simulated notification failure and generate one eligible lead. Retry the unsent jobs. Assignment counts and quota should stay fixed.

## Data model and allocation

Service and Provider join through Offer. Each Offer records whether the provider is mandatory. Rotation stores one cursor per service. Lead has a unique normalized mobile/service pair. Assignment uniquely identifies each lead/provider pair. Notice is a durable one-to-one job. Payment has a provider and many PaymentEvent rows keyed by gateway event ID.

| Service | Required | Rotation pool | Take |
| --- | --- | --- | --- |
| 1 | 1 | 2, 3, 4 | 2 |
| 2 | 5 | 6, 7, 8 | 2 |
| 3 | 1, 4 | 2, 3, 5, 6, 7, 8 | 1 |

The assessment lists service type as a field and routes by service, so the customer selects a service. The system selects providers. Mobile numbers use ten Indian digits, accepting spaces, parentheses, hyphens and optional +91, 91 or domestic 0 prefix.

The transaction takes PostgreSQL advisory lock 731905 before reading provider state. This serializes allocation, retries and payment processing across instances at READ COMMITTED. One shared lock keeps overlapping service pools consistent at demo scale. A bounded retry handles Prisma P2034 conflicts. Each rotation scans at most one circuit, skipping inactive or exhausted providers. Unavailable mandatory providers or insufficient capacity leave a pending record and reason with no deductions. Success updates exactly three provider rows, writes all assignments and jobs, advances the cursor and timestamps the lead in one commit. Database checks bound remaining quota to 0–10. Unexpected transaction errors roll everything back.

The simulated billing month starts at seed or a distinct successful renewal. A provider shares ten leads across services per period. Early renewal starts the next period immediately and discards unused quota. There is no automatic calendar refill. Provider.renewedAt represents paid activation, separate from operational eligibility. Received counts include previous periods. The first verified outcome closes a payment. Failed payments require a new subscription request. No real money moves.

The notification simulator marks jobs sent or records a failure after allocation commits. No email is sent. The panel can retry unsent jobs even if delivery was interrupted before the first attempt. Retries only touch Notice.

## HTTP API

Use JSON. Examples below use a fictional customer. IDs returned by the app are UUIDs.

```sh
curl -X POST http://localhost:3000/api/leads -H 'Content-Type: application/json' \
  -d '{"name":"Sample Customer","mobile":"9000000001","city":"Chennai","serviceId":1,"description":"Synthetic move request"}'
```

A valid request returns 201 with `{"id":"<uuid>","status":"allocated"}` or status pending. A repeat returns 409. Invalid fields return 422. Errors use `{"error":"message"}`.

| Method and path | Access and behavior |
| --- | --- |
| POST /api/session | Send `{"key":"<admin key>"}` to set the reviewer cookie. DELETE signs out. |
| GET /api/providers | Reviewer. Returns providers and assignment records. Append ?tools for pending leads, notices and recent verified events. |
| POST /api/subscribe | Reviewer. Send `{"providerId":1}` to create a pending payment with an id. |
| POST /api/webhook/payment-success | Signed gateway request. Accepts success and failed outcomes. |
| POST /api/test-tools | Reviewer. Examples include `{"kind":"payment","providerId":1,"mode":"success"}`, `{"kind":"allocate","id":"<lead UUID>"}` and `{"kind":"notify","id":"<assignment UUID>"}`. Generate sends kind generate, a lead object and boolean fail through the same allocation service as public requests. |

Example signed webhook from a trusted Node process with PAYMENT_ID set to the pending payment ID and WEBHOOK_SECRET exported:

```js
const {randomUUID,createHmac} = require('node:crypto')
const body = JSON.stringify({id:randomUUID(),paymentId:process.env.PAYMENT_ID,providerId:1,outcome:'success'})
const signature = createHmac('sha256',process.env.WEBHOOK_SECRET).update(body).digest('hex')
fetch('http://localhost:3000/api/webhook/payment-success',{
  method:'POST',headers:{'Content-Type':'application/json','x-signature':signature},body
}).then(r=>r.json()).then(console.log)
```

The server verifies HMAC-SHA256 over the exact bytes with a constant-time comparison. Invalid signatures return 401. Unknown payment/provider pairs return 404. A valid first success returns paymentId, eventId, status success, restored true and duplicate false. Replays return 200 with duplicate true and restored false. Conflicting reuse of an event ID returns 409. A distinct signed event against a completed payment is recorded without another quota change.

## Vercel and Neon

Import the existing GitHub repository on Vercel, select Next.js and the root directory. Set DATABASE_URL to the pooled Neon URL with TLS and set both secret variables in the production environment. Keep preview data separate. Use a direct Neon connection for migration commands on a trusted machine. For a fresh database use the quick start migration and seed commands. The assessment database was provisioned directly from the checked-in migration SQL and seeded separately. Before its first Prisma migration deployment, baseline it once with `npx prisma migrate resolve --applied 001_init` after verifying the schema. Deploy main, open /request-service and repeat the walkthrough on the deployed URL. Do not run destructive tests on the hosted demo.

## Verification

Use a disposable database named prowider_test. Set DATABASE_URL accordingly and export ALLOW_TEST_DB=yes-reset. The suite truncates test leads and payments and restores quotas. Run the commands in this order after installation and setting secrets.

```sh
npx prisma migrate deploy
npm run seed
npm run seed
npm test
npm run typecheck
npm run lint
npm run build
npx playwright install --with-deps chromium
npm run browser
```

[GitHub Actions run 2](https://github.com/varunigabv2025/Task/actions/runs/50898602296) passed these steps on PostgreSQL 16, including concurrent requests, duplicate delivery, transaction behavior, reconnects, protected APIs and a two-tab Chromium check against the production build. The pure rotation suite checks 1,632 cases. A separate PostgreSQL 18 smoke test confirmed migration, concurrent constraint enforcement and persistence after database restart. Hosted deployment verification is separate from CI.

The shared reviewer key and client-side pagination suit a small synthetic demo. Before using real customer data, add individual accounts, provider-level permissions, abuse protection and server-side pagination.
