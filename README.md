# Shin-Anjo Masjid Digital Prayer Display (public site)

Static site for GitHub Pages. No build step, no monthly cost.

- `index.html` — TV display (open this link on the TV / TV Bro). Navy/gold, big clock,
  Hijri + Gregorian dates, Prayer / Azan / Iqamah table, next-Iqamah countdown,
  Jumu'ah box, sunrise/sunset, rotating slides incl. 10-second Awwal Waqt Azan slide,
  EN / 日本語 / Bahasa Indonesia news ticker, emergency banner, Imam camera (HLS via hls.js).
- `admin.html` — phone admin. Password-protected (first visit sets the password).
  Big "Azan times" card first: fixed time wins over automatic, empty box = automatic.
  Iqamah (minutes after Azan or fixed), Jumu'ah, trilingual news, slides, camera, masjid name.
- `config.json` — all settings/news. Display polls it every 20 seconds (cache-busted)
  and caches the last copy in localStorage for offline use.
- `prayer.js` — in-app prayer calculation. Defaults: Shin-Anjo Masjid, Anjo
  (34.9586, 137.0906), Asia/Tokyo, MWL (Fajr 18°, Isha 17°), Shafi Asr (factor 1).
  Verified: 2026-12-20 Fajr 05:24, Sunrise 06:55, Dhuhr 11:49, Asr 14:25, Maghrib 16:43, Isha 18:09.

## Backend / sync (free)
GitHub itself is the free backend: admin "Save & Publish to TV" commits `config.json`
to this repo via the GitHub Contents API using a fine-grained personal access token
(contents: read/write on this repo only), pasted once on Ali's phone and stored only
in that phone's localStorage. GitHub Pages republishes in about a minute; the TV
picks it up on its next 20-second poll. No Firebase/Supabase signup, no cost.
Fallback: admin can download `config.json` and upload it to the repo manually.

## Deploy (one time, GitHub web)
1. Create public repo `goldfamilyjp/masjid-display`.
2. Upload `index.html`, `admin.html`, `config.json`, `prayer.js`, `README.md`.
3. Settings → Pages → Deploy from branch `main`, folder `/ (root)`.
4. Display: https://goldfamilyjp.github.io/masjid-display/
   Admin:   https://goldfamilyjp.github.io/masjid-display/admin.html
5. Create fine-grained token (github.com → Settings → Developer settings →
   Fine-grained tokens): only this repository, Contents read/write. Paste it once
   in admin on Ali's phone, set the admin password, press Save & Publish.

## TV
Android TV: install free TV Bro from Play Store, open the display link, full screen.
Camera HLS needs the streaming server to allow CORS.
