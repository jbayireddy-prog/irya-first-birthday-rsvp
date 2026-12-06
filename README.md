# Irya's First Birthday RSVP Website

Ready-to-deploy Next.js + TypeScript RSVP website for **Irya's First Birthday ("Our Little Ballerina Turns ONE")** on **December 13th, 2026**, connected directly to your existing Google Sheet (`118k1BoFsOnegm4g6cHtAO6F6hHwTA_PoJxxMu5UEB9U`) via Google Apps Script—with **zero Vercel environment variables** required.

## Quick Deploy Steps

### 1. Add Your Exact Invitation Image
Place your uploaded PNG invitation file into `public/images/` as:
```text
public/images/irya-invitation.png
```
*(A matching sea-green, ivory, and butter-yellow ballerina bunny fallback graphic is already included so the app builds and renders cleanly out of the box.)*

### 2. One-Time Google Apps Script Setup
1. Open your existing Google Sheet:
   `https://docs.google.com/spreadsheets/d/118k1BoFsOnegm4g6cHtAO6F6hHwTA_PoJxxMu5UEB9U/edit`
2. Click **Extensions → Apps Script**.
3. Replace the default code in `Code.gs` with the contents of `google-apps-script/Code.gs` and click **Save**.
4. Click **Deploy → New deployment** → Select type **Web app**:
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
5. Click **Deploy**, authorize permissions, and copy the **Web App URL** (`.../exec`).

### 3. Paste Your Web App URL
Open `src/config/rsvpConfig.ts` and paste your Web App URL:
```ts
export const GOOGLE_APPS_SCRIPT_WEB_APP_URL = "https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec";
```

### 4. Push to GitHub & Import to Vercel
1. Upload this project folder to a GitHub repository.
2. In [Vercel](https://vercel.com), click **Add New → Project**, select your repository, and click **Deploy** (no environment variables needed).
