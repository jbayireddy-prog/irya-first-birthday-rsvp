# Irya's First Birthday RSVP Website (Zero Google Setup)

Next.js + TypeScript RSVP website for **Irya's First Birthday ("Our Little Ballerina Turns ONE")** with built-in RSVP storage and two direct links on your Vercel app:

- **Guest Invitation & RSVP Page:** `https://irya-first-birthday-rsvp.vercel.app/`
- **Live Readable Guest List Table:** `https://irya-first-birthday-rsvp.vercel.app/guest-list`
- **Direct CSV File Download (Timestamp, Guest Name, RSVP Status, Number of Adults, Number of Children, Additional Note):** `https://irya-first-birthday-rsvp.vercel.app/api/rsvp/file`

## One-Click Permanent Storage on Vercel (No Google Account/Scripts Needed)
1. Upload these files to your GitHub repo so Vercel redeploys.
2. In your Vercel project dashboard, click **Storage → Create → Blob** (Vercel automatically connects it and sets `BLOB_READ_WRITE_TOKEN` for you—no copy-pasting needed).
