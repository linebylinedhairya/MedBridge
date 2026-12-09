# CareBridge

Mobile-friendly healthcare coordination for Pune: appointment requests, community assistance, doctor applications and admin verification. Built with React, TypeScript, Vite, Firebase Authentication and Firestore.

> CareBridge is a hackathon prototype, not a medical service. Seed doctors, donor matches and appointment slots are fictional examples. Do not enter real patient medical information.

## Run locally

```bash
npm install
copy .env.example .env.local   # Windows PowerShell: Copy-Item .env.example .env.local
npm run dev
```

The Firebase config is public web-app configuration. Keep `.env.local` on your computer; it is ignored by Git. Without it, the site opens in Judge Demo mode. `npm run build` type-checks and builds the site.

## Judge Demo

Open `/demo` (or click **Judge demo** on the home page) to use the patient, approved doctor, volunteer and admin demo accounts. The sample data is saved only in that browser. The hub can reset it or return to Firebase sign-in.

New signed-in users are shown a role-specific guided tour once. Visitors can start the tour from the home page; anyone can replay it with the floating **Guided tour** button. Choose English, Hindi or Marathi from the header. The profile menu also includes a saved larger-text setting, and keyboard users can use the skip-to-content link and visible focus outlines.

| Role | Email | Password |
|---|---|---|
| Patient | `patient@carebridge.demo` | `demo1234` |
| Approved doctor | `doctor@carebridge.demo` | `demo1234` |
| Volunteer | `volunteer@carebridge.demo` | `demo1234` |
| Admin reviewer | `admin@carebridge.demo` | `admin1234` |

## Firebase setup

1. Enable Email/Password in Firebase Authentication and create a Firestore database.
2. Copy `.env.example` to `.env.local` and fill in the Firebase web app configuration.
3. Deploy the included Firestore rules: install Firebase CLI, run `firebase login`, then `firebase deploy --only firestore:rules` from this folder.
4. Create the first admin in Firebase Console > Authentication. Copy that account's UID, then create `users/{UID}` in Firestore with fields `id` (string, same UID), `name` (string), `email` (string), and `role` (string: `admin`). This one-time owner setup is required because public registration cannot create admins.
5. The GitHub Pages Actions workflow builds and publishes `dist` using the provided Firebase web configuration by default; optional `VITE_FIREBASE_*` repository Actions variables can override it. These browser configuration values are public; never add a Firebase service-account key to the browser app. Pages is configured to use this workflow instead of publishing the raw source branch.
6. In Firebase Authentication > Settings > Authorized domains, add the GitHub Pages host (for example `linebylinedhairya.github.io`).
7. License uploads use Cloud Storage. Firebase currently requires the project to use the Blaze pay-as-you-go plan for Storage. Review its billing settings before enabling it. After Storage is enabled, run `firebase deploy --only storage` as well as `firebase deploy --only firestore:rules`.

Doctor registrations require a license PDF/JPG/PNG (10 MB max) and create a `Pending review` application. Admin reviewers sign in at `/admin/login`, inspect the registration number and uploaded file, then approve, request corrections or reject it. Approval creates the public provider listing and links it to the doctor's account.

## Install on a phone or computer

Deploy the site over HTTPS (GitHub Pages provides HTTPS), then use the floating **Install CareBridge** prompt or the browser's install option. On iPhone/iPad, open the site in Safari, tap **Share**, then **Add to Home Screen**. The installed app caches its shell for offline opening; Firebase data changes still need a network connection.

## Current workflows

- Patient: browse verified providers by locality, use device location to choose a nearby supported area, view doctor hours and open time slots, request a visit, rate completed care, and submit blood/medicine/help requests.
- Patient/donor: apply with blood-bank details and proof; an admin must approve the application before the donor listing is shown. Approved donors can pause or resume their listing.
- Volunteer: create a public non-clinical profile; patients can find available volunteers by locality and view ratings.
- Doctor: apply with a required license document, view application status, publish weekly hours and time slots, manage appointment requests, and see patient feedback after approval.
- Volunteer: accept a task, start it, send progress and complete it.
- Admin: review doctors, suspend listings, manage requests and inspect audit records.
- Blood donors submit their group, locality, issuing blood-bank details and a donor-card or blood-group proof document. Applications remain private and unavailable in matching until an admin approves them. Admin review is at `/admin/donor-verification`.
- Doctors can mark themselves unavailable. Future active appointments are flagged as disrupted; patients see a dashboard alert and can choose another verified provider and open slot. Rebooking releases the old active booking. Admins can review the scenario in `/admin/response` (Wakanda Medical Response System).
- Patient: request an ambulance or hospital vehicle from a selected hospital; admins track hospital confirmation and dispatch status.
- Notifications appear in the bell menu for appointment changes, doctor disruptions, donor review decisions and volunteer task progress. Volunteers can be filtered by rating, the donor directory by availability, and admin queues by application status, urgency and disrupted appointment status.

## Prototype limits

- Firestore rules protect role and document access, but admin provisioning is a manual console operation. Review the rules before using real data.
- Real donor proof uploads use Firebase Storage under private rules. Firebase Storage may require enabling the bucket / upgrading the billing plan for this Firebase project. Judge Demo stores only the filename and simulates approval; it never uploads a real document. Donor approval is an administrative screening step, not medical eligibility or a substitute for licensed blood-bank testing.
- No Cloud Functions, SMS/email reminders, payment, maps, or medical record storage. Locality search uses supported Pune areas; GPS selects the closest supported area rather than revealing exact coordinates.
- The Firebase browser configuration is public. Restrict its API key by referrer in Google Cloud Console and rely on Firebase Auth and Firestore Rules for access control.
