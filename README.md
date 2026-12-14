# A³ Store

A zero-cost personal app store Progressive Web App (PWA) for publishing your own Android apps, browser extensions, and desktop programs through **GitHub Releases** and **GitHub Pages**.

- **No servers, databases, accounts, ads, or tracking.**
- **Zero client-side API tokens:** GitHub Actions generates `catalog.json` at build time so visitors never hit GitHub API rate limits.
- **Installable & offline-capable:** Cache-first app shell, network-first `catalog.json`, and release binaries downloaded directly from GitHub Releases (never cached by the service worker).

---

## Architecture

```text
Owner → GitHub Releases (attach build file, Publish)
   ↓
GitHub Actions (.github/workflows/deploy.yml → scripts/build-catalog.mjs → vite build)
   ↓
GitHub Pages (https://<owner>.github.io/a3-store/)
   ↓
Visitor browses catalog.json & downloads directly from GitHub Release URLs
```

### Repository Layout

```text
a3-store/
├── apps/
│   └── sample-app/
│       ├── app.json             # App metadata & display config
│       ├── icon.png             # Square app icon (.webp, .png, .jpg, .jpeg)
│       └── screenshots/         # Optional preview images sorted alphabetically
├── public/
│   ├── manifest.webmanifest     # PWA manifest (base: /a3-store/)
│   ├── sw.js                    # Service worker (shell cache-first, catalog network-first)
│   └── icons/                   # Black & white SVG logos + exported PNGs (512, 192, 180, 32)
├── scripts/
│   ├── build-catalog.mjs        # Validates app.json files and matches GitHub Releases
│   └── generate-icons.mjs       # Regenerates PNG icons from public/icons/a3-icon.svg
├── src/
│   ├── main.ts                  # Shell bootstrap & view mounting
│   ├── router.ts                # Hash routing (#today, #apps, #app-<id>, etc.)
│   ├── theme.ts                 # Light / Dark / Auto theme & Black / White logo toggle
│   ├── motion.ts                # View Transitions, hero ribbon parallax, reduced-motion guards
│   ├── pwa.ts                   # Service worker registration & install prompt handling
│   ├── components/              # Dock, sidebar, app cards, Lucide icons, desktop QR codes
│   ├── data/catalog.ts          # Catalog loader, version comparison, local download tracking
│   ├── styles/                  # Design tokens and responsive layout styles
│   └── views/                   # Today, Catalog, Search (Fuse.js), Detail, Settings, About
├── .github/workflows/deploy.yml # Builds catalog & deploys to GitHub Pages
├── index.html                   # Inline pre-paint theme script + CSP placeholder
└── vite.config.ts               # Base /a3-store/, CSP SHA-256 hash plugin, SW precache plugin
```

---

## How to Add a New App (Step-by-Step)

You can add and publish a new app without touching any application code.

### 1. Create the app folder

Under `apps/`, create a folder whose name is your app ID (`lowercase letters, digits, and hyphens only`, starting with a letter or digit — e.g. `apps/my-notes/`):

```text
apps/my-notes/
├── app.json
├── icon.png          # optional (falls back to a monogram badge if omitted)
└── screenshots/      # optional (.webp, .png, .jpg, .jpeg)
    ├── 01-home.webp
    └── 02-dark.webp
```

### 2. Write `apps/<app-id>/app.json`

Every field below is validated by `scripts/build-catalog.mjs` (the build fails loudly if anything is invalid):

```json
{
  "id": "my-notes",
  "name": "My Notes",
  "type": "android",
  "tagline": "Fast offline notes in a tiny APK.",
  "description": "Full description shown on the app detail page.",
  "category": "Productivity",
  "platforms": ["Android 8.0+"],
  "install": "apk",
  "accent": "#5B5BFF",
  "featured": false
}
```

| Field | Required | Allowed values / format |
| --- | --- | --- |
| `id` | Yes | Must match folder name (`^[a-z0-9][a-z0-9-]*$`) |
| `name` | Yes | Non-empty display name |
| `type` | Yes | `"android"`, `"extension"`, or `"program"` |
| `tagline` | Yes | Short one-line summary |
| `description` | Yes | Full description for the app page |
| `category` | Yes | Category chip label (e.g. `"Productivity"`, `"Utilities"`) |
| `platforms` | Yes | Non-empty string array (e.g. `["Android 8.0+"]`, `["Chrome", "Brave"]`, `["Windows 11"]`) |
| `install` | Yes | `"apk"`, `"unpacked"`, `"userscript"`, `"exe"`, or `"zip"` |
| `accent` | Yes | 6-digit hex color (e.g. `"#5B5BFF"`) used for the app page colour bloom |
| `featured` | No | `true` or `false` (featured apps appear in the Today hero card) |

### 3. Push the app folder to `main`

Commit `apps/my-notes/` and push with **GitHub Desktop** (or `git push`). Pushing to `main` triggers a site rebuild, and the app will appear as **"Soon"** (no release yet) until you publish a release.

### 4. Publish a GitHub Release

1. Open your repository on **github.com → Releases → Draft a new release**.
2. Set the **Tag** to `<app-id>@<semver>` — for example: `my-notes@1.0.0`.
3. Write the release notes in the description — this becomes **"What's New"** on the app page.
4. Drag and drop the release asset file (`.apk`, `.zip`, `.user.js`, `.exe`, etc.) into the binaries area and wait for the upload to finish.
5. Leave **Set as a pre-release** and **Save draft** unchecked (drafts and pre-releases are skipped).
6. Click **Publish release**.

> **Important:** GitHub Desktop does not upload release binaries — always attach and publish release files on github.com. Enable two-factor authentication (2FA) on your GitHub account, and **never commit keystores, signing keys, or passwords** to this public repository.

The `Deploy A³ Store` workflow triggers automatically on `release` events, dispatches the build on `main`, rebuilds `catalog.json` with file size and SHA-256 digest, and deploys the updated site to GitHub Pages within minutes.

---

## One-Time Repository Setup

1. Keep `a3-store` as a **public** repository separate from your private source repositories (public repos give GitHub Pages and up to 2 GiB per release asset for free).
2. On github.com, open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.
3. Ensure Actions permissions allow workflows to run (`Settings → Actions → General → Read and write permissions` or default `GITHUB_TOKEN` with the workflow's `contents: read`, `actions: write`, `pages: write`, `id-token: write` permissions).

---

## Platform Publishing & Visitor Guides

- **Android (`.apk`):**
  - Google's Android developer verification begins rolling out globally in **January 2027**. Register as a developer (check the limited free tier) and keep **one signing key with a secure offline backup**. Unverified apps require visitors to complete a one-time setup with a restart and 24-hour wait.
  - Visitors can track updates automatically in **Obtainium** by adding your repository URL (`https://github.com/<owner>/a3-store`) and setting the tag filter regex shown on each app page (`^<app-id>@`).
- **Browser Extensions (`.zip` unpacked / `.user.js`):**
  - Chrome and Brave visitors unzip the archive, open `chrome://extensions` or `brave://extensions`, enable **Developer mode**, and choose **Load unpacked** (updates are manual).
  - Firefox requires Mozilla signing for permanent extension installs; publish a `.user.js` userscript (for **Tampermonkey**) when cross-browser script support is desired.
- **Windows Programs (`.exe` / `.zip`):**
  - Unsigned binaries may trigger Windows SmartScreen (**More info → Run anyway**). Each app page displays the release SHA-256 digest and a copyable PowerShell command (`Get-FileHash "<file>" -Algorithm SHA256`) so visitors can verify integrity before running.
- **Distribution Rights:** Publish only software and assets that you own or have explicit rights to distribute.

---

## Local Development & Verification

```bash
# Install dependencies
npm install

# Generate a local catalog from apps/ without calling GitHub API (releases will be empty)
npm run catalog:local

# Or fetch live GitHub Releases into public/catalog.json
GH_TOKEN=<your_token> GITHUB_REPOSITORY=<owner>/a3-store npm run catalog

# Start Vite dev server (served at http://localhost:5173/a3-store/)
npm run dev

# Type-check and build production bundle into dist/
npm run build

# Preview production build locally (exercises Service Worker & PWA install at /a3-store/)
npm run preview
```

### Regenerating PWA Icons

If `public/icons/a3-icon.svg` is updated, regenerate the 512, 192, 180 (`apple-touch-icon.png`), 32, and 512 maskable PNG icons:

```bash
node scripts/generate-icons.mjs
```

### Automated Checks

Run the verification script to test TypeScript, production build, CSP inline-script hash verification, SW precache manifest injection, `manifest.webmanifest`, and `build-catalog.mjs` edge cases (empty catalog, app with no release, malformed tag):

```bash
npm test
```

---

## Implementation Notes (Choices Made Where Spec Was Open)

- **Multi-app GitHub Release workflow dispatch:** On `release` events, `.github/workflows/deploy.yml` runs `gh workflow run deploy.yml --ref main` so the deployment always builds from the latest `main` branch (avoiding tag-checkout mismatches where `apps/` might differ from the release tag commit).
- **Hash query parameters for filter/search persistence:** `#apps?category=Productivity&sort=name` and `#search?q=sample` keep category filters, sort order, and search queries reload-safe while preserving clean GitHub Pages hash routing.
- **Build-time app media sync:** `scripts/build-catalog.mjs` copies `apps/<id>/icon.*` and `apps/<id>/screenshots/*` into gitignored `public/apps/<id>/` before `vite build`, keeping the source folders clean and self-contained.
- **Service worker precache injection:** `vite.config.ts` (`a3-sw-precache`) injects exact hashed `dist/assets/*` filenames and a content-hashed `BUILD_ID` into `dist/sw.js` at build time, while `apps/*` icons/screenshots are cached lazily on first view and release downloads are never intercepted or cached.
- **Client `localStorage` keys:** Only user preferences and local download version memory are stored on-device (`theme`, `logoBg`, and `a3_last_dl_<app-id>` for "Update" badges).
