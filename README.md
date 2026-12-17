<p align="center">
  <img src="static/icons/icon.svg" alt="PuckPilot Logo" width="84" height="84" />
</p>

<h1 align="center">PuckPilot</h1>

<p align="center">
  <strong>Your home espresso &amp; milk carafe co-pilot.</strong><br />
  Pour the exact milk you need, dial in your grinder for every bag of beans, and stay ahead of machine care. Offline-first and installable as a PWA.
</p>

<p align="center">
  <a href="https://chrisr1701.github.io/PuckPilot/"><strong>Launch Live App →</strong></a>
</p>

---

## Features

- **Zero-Waste Brew Bar & Carafe Gauge**
  Queue one or more drinks and see the exact fill level needed on your **Hot** and **Cool** milk carafes, displayed in practical **half-line carafe notches** (`Line 1` to `MAX`) or `ml` / `fl oz`, with live multi-refill planning when a round exceeds carafe capacity. Unverified drink sizes automatically guide you to **Fill to MAX** and let you report the finishing line in one tap.
- **Interactive Drink Glassware & Size Visuals**
  Every drink displays its authentic café vessel (cappuccino cup, tall latte glass, flat white cup, cortado tumbler, demitasse, mug, or iced glass) that smoothly scales across `S / M / L / XL` inside subtle dotted outlines for larger sizes.
- **Milk Calibration & Community Crowdsourcing**
  Fine-tune any drink & size to match your real-world machine output using **Carafe Lines**, **Kitchen Scale Weight**, or **Volume**, and share verified pours directly to the GitHub-backed community dataset (`static/community-calibrations.json`).
- **Grinder Dial-In Helper**
  Track each bag of beans, roast level, and burr setting, log shot times & taste diagnostics (sour, bitter, watery, balanced), and get actionable dial-adjustment guidance.
- **Machine Template Creator**
  Ships pre-configured for the **De'Longhi Magnifica Duo** (dual Hot & Cool carafes) and includes a visual **Machine Template Creator** so you can add, edit, export, and import JSON profiles for any espresso machine, supporting **Dual Carafe**, **Single Carafe**, and **Direct Intake Tube** milk systems.
- **Recipes, Profiles & Care Tracker**
  Create custom drinks, pin per-user Quick Pours across household profiles, and track daily/periodic care tasks (carafe cleaning, drip tray, water filter, descaling, brew unit).
- **Guided Setup, Offline PWA & Custom Flight Deck Theme**
  First-run step-by-step setup wizard, full offline caching via Service Worker, local-first storage with JSON backup/restore, and a bespoke **PuckPilot** Skeleton theme in Dark & Light modes.

---

## Tech Stack

- **Framework:** [SvelteKit 2](https://svelte.dev/docs/kit) & [Svelte 5](https://svelte.dev/) (Runes)
- **UI & Theming:** [Skeleton](https://www.skeleton.dev/) (`@skeletonlabs/skeleton` + `@skeletonlabs/skeleton-svelte`) & [Tailwind CSS v4](https://tailwindcss.com/)
- **Icons:** [Lucide Svelte](https://lucide.dev/)
- **Testing:** [Vitest 3](https://vitest.dev/)
- **Deployment:** Static PWA via `@sveltejs/adapter-static` on GitHub Pages

---

## Getting Started

### Prerequisites

- **Node.js 22+** and `npm`

### Local Development

```bash
git clone https://github.com/ChrisR1701/PuckPilot.git
cd PuckPilot
npm install
npm run dev
```

### Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local Vite development server |
| `npm run check` | Run `svelte-kit sync` and TypeScript/Svelte diagnostics (`svelte-check`) |
| `npm run test` | Run the Vitest unit test suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run build` | Build the static production PWA into `build/` |
| `npm run preview` | Preview the production build locally |

---

## Project Structure

```text
src/
├── app.css                         # Tailwind v4 + Skeleton + PuckPilot theme entry
├── app.html                        # HTML shell, PWA metadata, initial theme hydration
├── service-worker.ts               # Offline asset caching for PWA install
├── routes/
│   ├── +layout.svelte              # App bar, profile menu, bottom nav & setup gate
│   └── +page.svelte                # Main tab switcher (Brew, Recipes, Calibrate, Care, Settings)
└── lib/
    ├── components/                 # UI views & reusable SVG visuals (CarafeGauge, DrinkVisual, PuckPilotLogo, etc.)
    ├── data/                       # Default drinks, De'Longhi Magnifica Duo preset, machine template helpers
    ├── stores/                     # Reactive Svelte 5 app state store
    ├── styles/                     # Custom PuckPilot ("Flight Deck") Skeleton theme CSS
    ├── types/                      # Shared TypeScript domain types
    └── utils/                      # Pure calculation, calibration, carafe, grinder & storage logic + unit tests
static/
├── community-calibrations.json     # Verified crowdsourced pour dataset synced on app load
├── icons/                          # SVG & PNG PWA icons (180, 192, 512)
└── manifest.webmanifest            # PWA manifest
```

---

## Deployment

Pushes to `main` automatically run `npm run check`, `npm run test`, and `npm run build` via [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) and publish the static site to **GitHub Pages** at `https://chrisr1701.github.io/PuckPilot/`.
