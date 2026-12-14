# Echoes of Gratitude — Beginner Setup & Launch Guide

This guide walks you step by step through setting up **Firebase (free Spark plan)**, creating your **Operator** and **Prayer Team** logins, deploying to **Vercel**, and generating the **QR code** for the entrance.

---

## Part 1: Create Your Free Firebase Project (5 minutes)

1. Go to [https://console.firebase.google.com](https://console.firebase.google.com) and sign in with a Google account.
2. Click **Create a Firebase project** (or **Add project**).
3. Name it `echoes-of-gratitude` and click **Continue**.
4. You can turn **Google Analytics** off (not needed) and click **Create project**.
5. When it finishes, click **Continue**.
6. Stay on the free **Spark plan** (you do **not** need to add a credit card or upgrade to Blaze).

---

## Part 2: Turn On Cloud Firestore & Add Security Rules (3 minutes)

1. In the left sidebar, click **Build** → **Firestore Database** → **Create database**.
2. Choose **Standard edition**, pick a location close to Ghana (for example, `eur3 (europe-west)` or `europe-west1`), and click **Next**.
3. Choose **Start in production mode** and click **Create**.
4. Once the database opens, click the **Rules** tab at the top.
5. Delete everything currently in the editor, copy the entire contents of `firestore.rules` from this project folder, paste it in, and click **Publish**.

> **What these rules protect:**
> - Guests can only read `public/programme` and `public/state` (no admin times, no hidden items).
> - Guests can only **create** prayer requests (at most 1 per minute) and can never read anyone's prayer requests.
> - Approved **Operator** accounts (main admin) can move the live highlight **and** read, mark as prayed, and delete prayer requests.

---

## Part 3: Turn On Firebase Authentication (2 minutes)

1. In the left sidebar, click **Build** → **Authentication** → **Get started**.
2. Open the **Sign-in method** tab:
   - Click **Email/Password** → switch **Enable** ON (leave "Email link" OFF) → click **Save**.
   - Click **Add new provider** → click **Anonymous** → switch **Enable** ON → click **Save**.
     *(Anonymous sign-in is triggered only when a guest taps "Send prayer request", never on page load, so Firestore can stop spam on the free plan.)*

---

## Part 4: Approve Your Operator Account in Firestore

Because public sign-up is disabled and nobody can promote themselves from the browser, add your operator UID to the `admins` collection once in Firebase Console:

1. Go to **Build** → **Firestore Database** → **Data** tab.
2. Click **Start collection** and set **Collection ID** to `admins` → click **Next**.
3. Set **Document ID** to `operator-main-eog2026` (the Operator User UID).
4. Add one field:
   - Field: `role`
   - Type: `string`
   - Value: `operator`
5. Click **Save**.

---

## Part 5: Copy Your Firebase Web App Keys

1. Click the **gear icon** next to **Project Overview** (top-left) → **Project settings**.
2. Scroll down to **Your apps** and click the web icon **`</>`**.
3. Enter nickname `echoes-web` (leave Hosting unchecked) → click **Register app**.
4. You will see a `firebaseConfig` block with 6 values:
   - `apiKey`
   - `authDomain`
   - `projectId`
   - `storageBucket`
   - `messagingSenderId`
   - `appId`
5. Keep this page open — you will paste these 6 values into `.env.local` (for local testing) and into Vercel (for your live website).

### To test locally on your computer
1. Copy `.env.example` to a new file named `.env.local` in `j:\EOG`.
2. Paste your 6 Firebase values after each `=`.
3. Restart `npm run dev` (or run `npm run dev` in `j:\EOG`).
4. Open `http://localhost:5173/admin`, sign in with your admin email and password, and tap the gold **"Set up event programme"** button once. That automatically populates all 13 programme items cleanly into Firestore!

---

## Part 6: Deploy to Vercel (Free)

1. Push this project folder to a GitHub repository (make sure `.env.local` is **not** committed — it is already in `.gitignore`).
2. Go to [https://vercel.com](https://vercel.com), sign in with GitHub, and click **Add New… → Project**.
3. Select your `echoes-of-gratitude` repository and click **Import**.
4. Vercel auto-detects **Vite**. Before clicking Deploy, expand **Environment Variables** and add these 6 keys from Part 5:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
5. Click **Deploy**. In about 1 minute, Vercel will give you your live HTTPS link (e.g., `https://echoes-of-gratitude.vercel.app`).
6. Open `https://your-site.vercel.app/admin`, sign in once, and tap **"Set up event programme"** if you haven't already done so locally.

---

## Part 7: Make the Entrance QR Code

1. Copy your live public link (for example, `https://echoes-of-gratitude.vercel.app` — **not** `/admin`!).
2. Go to a clean, free static QR generator that does not expire or add tracking redirects, such as:
   - [https://www.qr-code-generator.com](https://www.qr-code-generator.com) (choose **URL** and select **Static** / download PNG or SVG), or
   - [https://goqr.me](https://goqr.me) (100% static, never expires).
3. Paste your exact live HTTPS URL and download the **SVG** (best for print banners/stands) or a high-resolution **PNG** (at least 1000×1000 px).
4. Print a test sheet and scan it with both an **Android** phone and an **iPhone** using mobile data (turn Wi-Fi off!) before printing the final entrance banners.

---

## Quick Pre-Event Check (Day Before — 18 Dec 2026)

- [ ] Open your live link on a phone over mobile data and confirm the loader, hero, and programme load cleanly.
- [ ] Sign in to `/admin` on the operator's phone and press **Next** → confirm a second phone on `/` updates immediately.
- [ ] Advance to item **#6 (MC interlude)** in `/admin` → confirm the guest phone stays highlighted on **#5 (Praise)** and never shows "MC interlude".
- [ ] Press **Reset** in `/admin` before doors open so no item is prematurely marked `"Now"`.
- [ ] Submit one test prayer request on `/`, confirm it appears in `/admin` under your Operator login, and delete the test request.
