# HydroGhost — Every Drop Brings Life

A small, original Halloween-themed water journal. Meet **Miso**, a friendly water spirit, record what you actually drank, and keep a little collection of goal-day ghosts. Private by design: no account, analytics, backend, or paid service.

Created as a **standalone Kiroween 2026 project**, not a release or reskin of the earlier Health Water App. No code, assets, data, or Git history from that project were copied into this app.

## What works

- Personal daily goal, quick 1/2/3-cup entries, and a custom amount.
- Three cosmetic spirit states, original inline SVG/CSS artwork, and responsive mobile/desktop layouts.
- Local-calendar-day progress and today's timestamped history; undo touches only today's latest entry.
- One collectible per local goal-day. Undoing, changing the goal, or logging extra water cannot mint another reward for that day. Already-earned spirits stay earned.
- Actual intake remains recordable above the goal, while the visual progress stays capped at 100% and there are no extra rewards.
- Versioned local storage, defensive restoration, visible save-failure feedback, and a read-only safeguard for unknown future data versions.
- Offline shell after a successful initial visit and service-worker installation. The app touches only its own storage key and HydroGhost-prefixed caches, not a sibling app's data.
- Keyboard controls, labeled inputs, live status feedback, accurate progress-bar accessibility values, and reduced-motion support.

**This is a playful journal, not medical advice.** One cup in this app means 250 mL. The default 8 cups is an editable starting value, not a recommendation. Input limits are software-validation limits, not medically safe or recommended intake levels. Do not drink extra water for a reward.

## Run locally

There are no production dependencies or build step. Use an HTTP server; opening `index.html` directly with `file://` does not support the JavaScript modules and offline worker correctly.

```bash
# From this repository, with Python 3 installed:
python3 -m http.server 4173
```

Open **http://localhost:4173/**. After the first successful load and service-worker activation, the application shell can reload offline. A static HTTPS host such as GitHub Pages also works; application URLs are relative to the deployed directory. `.nojekyll` is included for a plain static Pages deployment.

## Tests

Requires Node.js 20 or newer. No npm install is required.

```bash
npm test
```

The checked-in test suite uses `node:test`, strict assertions, and explicitly injected fake Storage. It covers local dates, invalid/finite numeric values, decimal precision, day-filtered totals, progress caps, all three spirit states, day-safe undo, idempotent rewards, persistence and corruption handling, future-version protection, failed writes, midnight preservation, and service-worker isolation.

Final local review on December 4, 2026: **36/36 Node tests passed**. Independent Chromium browser review also passed **12/12 scenarios**, including actual offline reload, daily rollover, reward replay, storage failure feedback, and unrelated-origin-cache preservation. No application page errors or external app requests were observed in those browser checks. These are local verification results, not a claim that deployment, physical Android testing, or contest submission is complete.

## Privacy and data behavior

- The app stores one versioned JSON record under `hydroghost.version` on the current origin. It does not call `localStorage.clear()`.
- Past entries remain in the stored record when the calendar day changes. The current UI shows today's entries; older dates are not yet browsable in the interface.
- Rewards are keyed by the local day when earned. Changing a goal can acknowledge existing logged intake without asking the user to drink more.
- Custom amounts are rounded to one decimal cup. Totals use integer tenths to avoid floating-point artifacts.
- Device/browser storage is the only copy. Clearing site data, switching browser/profile, or private-browsing expiry can remove it. There is no cloud sync or backup/export UI in this MVP.
- In case of a storage write failure, the app says the changes are **not saved**. Unsaved changes remain in the open tab only.
- The service worker caches local static assets. No tracking requests, remote fonts, or third-party runtime code are used.

## Kiro use and authorship

The original application scaffold, domain functions, UI/state/render structure, service worker, manifest, styles, icon, and initial tests were generated in actual **Kiro CLI** sessions using **Qwen3 Coder Next**. A second real Kiro repair pass revised local-day handling, versioned persistence, cache-prefix cleanup, and other code.

The final review then corrected remaining reward-transition, undo, validation, storage, accessibility, and service-worker edge cases; substantially refined the original visual presentation; and replaced the initial hand-rolled test counter with genuine Node test-runner assertions. This repository is an AI-assisted collaboration: the final corrected source is **not claimed to be entirely authored by Kiro**, nor do passing final tests retroactively make the earlier Kiro output correct. Specifications and the implementation checklist live in `.kiro/specs/hydroghost/`. Session evidence is retained separately and can be sanitized for publication without exposing credentials.

## Current scope

This is a browser MVP, not a native Android build. There are no reminders, accounts, medical recommendations, cloud synchronization, social leaderboards, purchases, or paid AWS resources. No claim is made here that the Kiroween entry has been submitted or accepted.

## Files

| File | Purpose |
| --- | --- |
| `index.html`, `styles.css`, `icon.svg` | Original interface and local artwork |
| `app.js` | DOM, events, rendering, user feedback, day refresh |
| `domain.js` | Validation, progress, rewards, undo, storage |
| `sw.js`, `manifest.webmanifest` | Offline static shell and web-app metadata |
| `tests/*.test.js` | Domain and service-worker assertions |
| `.kiro/specs/hydroghost/` | Requirements and verified implementation scope |

Source repository: [yjwwuwei/hydroghost-kiroween-2026](https://github.com/yjwwuwei/hydroghost-kiroween-2026)

## License

MIT, copyright © 2026 yjwwuwei. All included ghost, moon, potion, pumpkin, and interface illustrations are original local SVG/CSS created for this project.
