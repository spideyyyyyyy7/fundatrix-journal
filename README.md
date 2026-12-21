# Fundatrix Journal — Modular Firebase Hosting, Google Drive & GitHub Setup

## Folder Structure
- `public/index.html` — Live standalone app (ready to deploy immediately)
- `public/css/main.css` — Custom dark Obsidian theme styles
- `public/sections/` — Separate HTML sections (`friends.html`, `referrals.html`, `privacy.html`) for easy future editing
- `public/js/` — Modular JS helpers (`firebase-config.js`, `drive-storage.js` for Google Drive `appDataFolder`, `csv-import.js`, `app.js`)
- `functions/index.js` — Tamper-proof Cloud Functions (`initUserAccount` gives 1 month free; `qualifyFirstTradeReferral` enforces 10 unique referrals with ≥ 1 trade → +90 days free)
- `firestore.rules` — Strict rules blocking client-side edits to `googleUid`, `referralCount`, and `accessExpiresAt`
- `.github/workflows/firebase-hosting-merge.yml` — Auto-deploy on push to `main`

## Quick Deploy
1. Replace `YOUR_FIREBASE_PROJECT_ID` in `.firebaserc` and `.github/workflows/firebase-hosting-merge.yml`.
2. Fill your Firebase config in `public/js/firebase-config.js`.
3. Push to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial Fundatrix Journal"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/fundatrix-journal.git
   git push -u origin main
   ```
4. Deploy Hosting, Rules & Functions:
   ```bash
   firebase deploy --only hosting,firestore:rules,functions
   ```
   *(Note: Enable Google Drive API in Google Cloud Console and add `https://www.googleapis.com/auth/drive.appdata` to your OAuth consent screen for Drive storage.)*
