# SafeRoute — walk home, watched over

A route-safety assistant for people traveling alone at night. SafeRoute scores routes
on lighting, crowd density, and reported incidents — so you can pick the *safer* way,
not just the shortest one.

## Features

- **Interactive night map** — a stylized SVG street map (no external map API/key
  needed) with glowing streetlights, live-colored streets, and start/destination pins.
- **2–3 scored routes** per search — Safest, Fastest, and Balanced — each with a
  0–100 Safety Score computed from lighting, crowd density, and incident/report data.
- **Risk breakdown per route** — dim lighting, low foot traffic, past incidents, and
  live community reports along the path, plus a nudge toward the safer alternative.
- **Community reporting** — report harassment, dark streets, unsafe crossings, or
  other concerns on any street; reports instantly lower that street's live score.
- **SOS button** — hold-to-send countdown, per-contact delivery animation, a copyable
  "live location" link, and a direct dial to emergency services. Trusted contacts are
  editable and persisted.
- **Real-time-looking updates** — conditions drift every ~22s (simulated foot traffic /
  lighting changes) with a live "updated Xs ago" indicator and toast notifications.
- **Everything persists** — reports, contacts, and live conditions are saved to
  `localStorage`, so the app behaves like a real product across reloads.

## Getting started

```bash
npm install
npm run dev
```

Then open the printed local URL (typically `http://localhost:5173`).

## Build for deployment

```bash
npm run build
```

Outputs a static site to `dist/` — deployable to Vercel, Netlify, Cloudflare Pages,
GitHub Pages, or any static host. No environment variables or API keys required.

## Project structure

```
src/
  App.jsx              — app shell, state, live-update simulation
  main.jsx             — React entry point
  index.css            — design tokens + all styling
  data/mockData.js      — street graph (nodes/edges), seed reports, contacts
  utils/graph.js        — pathfinding + route scoring/labeling
  utils/safety.js       — safety-score math, color/label helpers
  hooks/useLocalStorageState.js — persisted state hook
  components/           — SearchPanel, MapView, RouteList, ReportModal,
                           SOSButton, SOSModal, MapLegend, Toasts, SafetyGauge
```

## Notes

- The map is a self-contained mock city graph — swap `data/mockData.js` and the
  distance math in `utils/graph.js` for a real geocoding/directions API to go live.
- All "live" data (crowd/lighting drift, simulated report toasts) is generated
  client-side for demo purposes; no network calls are made.
