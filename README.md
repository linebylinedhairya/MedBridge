# CareBridge (hackathon demo)

Healthcare coordination for Pune: appointments, blood/medicine/other assistance, and volunteer support.
React + TypeScript + Vite + Tailwind + React Router + Lucide.

> **Demo mode.** All providers, donors, slots and tasks are fictional sample data. Nothing is verified live.
> CareBridge coordinates access and support. It does not diagnose or prescribe.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build
```

## Publish a live link (GitHub Pages)

1. Create a new GitHub repository and push this folder to the `main` branch:
   ```bash
   git init && git add . && git commit -m "CareBridge demo"
   git branch -M main
   git remote add origin https://github.com/YOUR-USER/YOUR-REPO.git
   git push -u origin main
   ```
2. In the repo go to **Settings > Pages** and set **Source** to **GitHub Actions**.
3. The **Deploy to GitHub Pages** workflow runs on every push to `main`. When it turns green (about 1 minute),
   your link is `https://YOUR-USER.github.io/YOUR-REPO/` (also shown in the workflow run).

Notes: the site uses hash URLs (`/#/explore`) so refreshing and sharing deep links work on Pages. Demo data lives in each
visitor's own browser (localStorage), so visitors do not see each other's changes. "Reset demo data" is in the profile menu.

## Demo accounts (local only)

| Role | Email | Password | Sign-in page |
|---|---|---|---|
| Patient | patient@carebridge.demo | demo1234 | /login |
| Doctor (approved) | doctor@carebridge.demo | demo1234 | /login |
| Volunteer | volunteer@carebridge.demo | demo1234 | /login |
| Admin | admin@carebridge.demo | admin1234 | /admin/login |

You can also register new patients, volunteers and doctors. A new doctor starts as **Pending review** and is
hidden from the directory until an admin approves them. "Reset demo data" is in the profile menu.

## 3-minute demo script

1. Patient: Explore > Dr. Rohan Kulkarni > pick online/in-person, date, slot > submit.
2. Doctor (sign out, sign in as doctor): Confirm the request. Sign back in as patient to see **Confirmed**.
3. Patient: Get help > Blood > O+ > submit. See sample donor matches (no phone numbers/addresses). Filter the donor directory.
4. Patient: Get help > Community support > post a transport request.
5. Volunteer: Available > Accept > Start > Mark completed. Patient tracker updates; task lands in Completed history.
6. Register a doctor > admin portal > Doctor verification > Approve. Doctor now appears in Explore. Check Audit logs.

## Requirement map (Track 03)

| Requirement | Where |
|---|---|
| Hospitals, clinics, doctors; search/filter by specialty & location | `/explore` |
| Provider details + sample slots, online/offline booking | `/doctors/:id` |
| Status tracking, patient + doctor see same state | `/appointments`, `/doctor/dashboard` |
| Blood / medicine / other requests, donor match + filters, tracker | `/assistance`, `/blood-requests` |
| Transport / supplies / elderly care requests | `/assistance?tab=support` |
| Volunteer Available / Active / Completed, accept/start/progress/complete | `/volunteer/dashboard` |
| Doctor verification (manual, admin only) | `/doctor/verification`, `/admin/doctor-verification` |
| Audit log | `/admin/audit-logs` |

## Architecture

- `src/lib/store.tsx` is the **data layer** (localStorage-backed, shared by all roles). UI only calls `useStore()`.
- `src/lib/data.ts` holds clearly labelled fictional seed data.
- `src/pages/*` are feature screens; `src/components/*` are shared UI and layout.

## Known limitations (be honest in the pitch)

- Auth, roles and "admin-only" actions are **client-side demo logic**. Real security needs Firebase Auth custom
  claims, Security Rules and Cloud Functions (below). Passwords in the demo store are plaintext by design: demo only.
- The volunteer "claim" is not concurrency-safe here; production must use a Firestore transaction.
- No real document upload, payments, SMS/email, maps, or live availability.
- Not reviewed for Indian data-protection obligations (DPDP Act). Do not claim compliance without legal review.

## Moving to Firebase (Stage 5)

1. Create a Firebase project; enable Email/Password auth, Firestore and Storage. Copy `.env.example` to `.env` and fill the placeholders.
2. `npm i firebase`; add `src/lib/firebase.ts` reading `import.meta.env.VITE_FIREBASE_*`.
3. Replace each action in `store.tsx` with Firestore calls. Keep the same function names so pages don't change.
4. Cloud Functions (trusted): `approveDoctor` / `rejectDoctor` / `suspendDoctor` (check `request.auth.token.admin`, write the audit log),
   `claimTask` (Firestore transaction), `createBloodRequest` (server-side donor matching), `setUserRole`.
5. Security Rules: patients read/write only their own docs; doctors read only appointments with their `providerId`;
   volunteers read only `tasks` (no patient records); `doctorApplications` write-once by owner, status changes by admin function only;
   credentials in Storage readable by admin only. Add App Check and rate limiting.

## Ideas to add next

**Quick wins:** SMS/WhatsApp reminders; Hindi & Marathi UI; map view with distance sorting; saved/favourite providers;
reviews after completed visits; PWA/offline mode; dark mode; accessibility audit with a screen reader.

**Higher impact:** emergency-info card (blood group, allergies, emergency contact) the patient controls; donor eligibility
tracker (90-day gap) and reminders; real e-prescription upload with pharmacist verification; teleconsult video link;
volunteer ratings, badges and background-check status; NGO and blood-bank partner dashboards; analytics for admin
(response time, fulfilment rate); consent and data-export/delete controls for patients.
