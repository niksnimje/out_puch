# Punch Tracker

My own punch-in/out log (lift) to compare with the company punch-machine report.

## Features
- **Today**: one big button for Punch IN / Punch OUT (time saved with seconds), live timer, target-hours progress, "leave at" time, undo punch out.
- **Manual ± adjust**: quick -30/-15/-5/+5/+15/+30 buttons or custom minutes with a reason.
- **History**: date-wise list with monthly total, average and balance against target. Tap any day to edit it, or add a missed day.
- **Compare**: type the company report's machine IN/OUT for each day and see the difference (mine vs company) per day and per month. Mismatches are highlighted. CSV export.
- **Dark, mobile-first UI**. Can be added to the phone home screen (PWA manifest).
- **Storage**
  - No Firebase keys → saved in the device's localStorage ("Device" badge).
  - With Firebase keys → Google login + Firestore, **live sync** between phone and PC, works offline too ("Live" badge).
- Backup: JSON/CSV export, JSON import.

## Run
```bash
npm install
npm run dev        # also opens on the LAN so you can test from a phone on the same Wi-Fi
npm run build      # production build -> dist/
```

## Live sync setup (Firebase, free tier)
1. Create a project at https://console.firebase.google.com
2. **Build → Authentication → Sign-in method → Google** → Enable.
3. **Build → Firestore Database → Create database** (production mode).
4. In Firestore **Rules**, paste the contents of `firestore.rules` and publish (only your own data is readable).
5. **Project settings → Your apps → Web app (</>)** → copy the config.
6. Copy `.env.example` to `.env.local` and fill in the values.
7. Deploy (Vercel / Netlify / Firebase Hosting). Add the env vars on the hosting side too, and
   add your hosting domain under **Authentication → Settings → Authorized domains**.

Data path: `users/{uid}/days/{YYYY-MM-DD}`

## Comparison logic
- **My total** = (my OUT − my IN) + manual adjustments
- **Company total** = machine OUT − machine IN
- **Diff** = my total − company total (positive means the company shows less than you)
