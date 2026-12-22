# Formiqo · 3D Print Costing & Pricing

A profit calculator for a Bambu Lab A1 3D printing business. It works out what a print costs
and what to sell it for.

```
filament         = grams × (spool price ÷ spool weight)
+ waste allowance = filament × 10%   (failed prints, purge, spool ends; adjustable per project)
electricity      = (watts ÷ 1000) × print hours × latest Meralco ₱/kWh
PRINTING COST    = filament + waste allowance + electricity
+ machine depreciation & maintenance allowance + labor / handling + packaging
PRODUCTION COST  = printing cost + business costs
SUGGESTED PRICE  = production cost ÷ (1 − target margin)
profit           = price − production cost;  margin = profit ÷ price
```

Example (Dr. Doom: 60 g PLA+ at ₱0.85/g, 6 h, waste allowance set to 0%, electricity ₱11.03):
printing cost ₱62.03 → + ₱10 machine + ₱20 labor + ₱10 packaging = ₱102.03 production cost →
at 40% margin, suggested price **₱170.05**, profit ₱68.02. Profit excludes platform fees, taxes and delivery.

## Features

| Screen | What it does |
| --- | --- |
| Calculator | Filament(s) and grams, print time, machine allowance, labor, packaging and target margin. Shows the suggested selling price, a price-scenarios table, a "try your own price" check, and the full cost breakdown. |
| Filament Prices | Your price list: brand, type, colour, spool weight, current price. Edit a price whenever it changes. |
| Saved Projects | History of saved costings. Prices are snapshotted, so later price changes don't rewrite old quotes. |
| Settings | Meralco rate (Auto/Manual), printer and its wattage, default waste allowance %, default machine/labor/packaging/margin, backup/restore. |

Your data is saved in your browser (localStorage). Use **Settings → Download backup** to keep a copy or move it to another device.

## How the Meralco rate stays current

Meralco has no public rate API, and browsers can't read meralco.com.ph directly. So:

1. A scheduled GitHub Action (`.github/workflows/meralco-rate.yml`) runs **daily**. It runs
   `scripts/update-meralco-rate.mjs`, which reads Meralco's news and advisories pages, finds the
   "overall rate for a typical household … ₱X per kWh", and saves it to `public/meralco-rate.json`.
2. The Action then rebuilds the app and deploys it to GitHub Pages.
3. The app loads `meralco-rate.json` when it opens, every 6 hours, and when you come back to the tab.
   In **Auto** mode it uses that rate right away.

Safeguards:
- If the checker can't read Meralco's page, it **keeps the last known rate** and flags a warning on the Action run.
- Rates outside ₱5 to ₱40 per kWh are rejected as mis-reads.
- The app warns you if the rate hasn't been confirmed in 35 days.
- Switch to **Manual** in Settings to type in a rate yourself at any time.

## Run locally

```bash
npm install
```

```bash
npm run dev
```

Other scripts: `npm test` (unit tests), `npm run build` (creates a single-file `dist/index.html` plus `dist/meralco-rate.json`).

To check the rate by hand (needs internet access to meralco.com.ph):

```bash
node scripts/update-meralco-rate.mjs
```

## Deploy (GitHub Pages)

1. Merge into `main`.
2. In the repository, go to **Settings → Pages → Source** and choose **GitHub Actions**.
   (Pages on a private repository needs a paid GitHub plan. Otherwise, make the repository public,
   or host `dist/` on Netlify, Vercel, or Cloudflare Pages and keep the Action for the rate updates.)
3. Run the **Update Meralco rate & deploy** workflow once from the Actions tab.

## Project structure

```
src/
  domain/      pure logic: types, costing formulas, defaults, rate-file validation (unit tested)
  storage/     localStorage persistence, backup format, Meralco rate fetch hook
  components/  React UI (Calculator, FilamentLibrary, SavedProjects, SettingsPanel, …)
scripts/       Meralco rate checker + parser (unit tested)
public/        meralco-rate.json (kept current by the workflow)
```

## Android app (APK)

The same app is packaged for Android with [Capacitor](https://capacitorjs.com/) (`android/`).

**Getting updates:** every push to `main` or a `claude/**` branch runs `.github/workflows/android-apk.yml`,
which builds a signed APK and publishes it as a **GitHub Release** (`v1.0.<build number>`).

1. On your phone, open the repository's **Releases** page in the GitHub app or a browser (signed in).
2. Download `Formiqo-1.0.N.apk` and open it. The first time, allow "Install unknown apps" for that app.
3. For updates, install the newer APK over the old one. **Your filaments, settings and saved projects are kept.**

**Signing key:** every build is signed with the same key so updates install over the old app. The key is never
committed. It lives in two repository secrets (Settings → Secrets and variables → Actions):
`ANDROID_KEYSTORE_BASE64` (the keystore file, base64-encoded) and `ANDROID_KEYSTORE_PASSWORD`. Keep an offline
copy of the keystore too: if it is lost, the next APK can only be installed after uninstalling the app
(back up your data first).

**Meralco rate in the app:** the app uses whichever is newer of the rate built into the APK and the online
copy on GitHub Pages (if Pages is enabled), so with Pages on, new monthly rates arrive without reinstalling.

**Backup:** Settings → *Save / share backup* opens Android's share sheet (save to Files or Drive, or send it to
yourself). *Restore from backup* picks the file back up.

Build locally (needs JDK 21 and the Android SDK):

```bash
npm run build && npx cap sync android && cd android && ./gradlew assembleRelease
```
