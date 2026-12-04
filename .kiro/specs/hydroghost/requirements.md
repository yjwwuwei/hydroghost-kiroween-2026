# HydroGhost requirements — prepared for Kiro development
Build a standalone original English-language mobile-friendly offline-first web app. Health Water App is prior work and inspiration only. Do not copy any of that repository's code, assets, data, or Git history.

1. Users can choose a daily goal, log water using quick amounts or a validated custom amount, inspect today's history, and undo the latest log.
2. A friendly original ghost reacts to progress, with at least three visual states. Unlock a collectible when reaching the goal for the first time on a day. A day's reward cannot be minted more than once, and over-goal intake grants no extra progress, experience, or reward. Do not push a medical goal, claim health benefits, or encourage more intake after the user-defined goal.
3. Save settings, logs, and earned collectibles locally; no account, hosting API, or analytics. Continue to load after initial visit offline (service worker; use only relative URLs for GitHub Pages).
4. Keyboard-friendly controls, accessible labels and feedback, reduced-motion support, readable contrast, polished responsive Halloween visual design using original local artwork.
5. Tests verify date-local totals, validation, undo, capped rewards, one reward per day, safe restoration, and shell reload offline. Provide an MIT license, run instructions, attribution/provenance, and only truthful Kiro usage evidence. No remote writes or account changes.

## Final-review clarifications

- A cup is defined as 250 mL. The default goal is only an editable starting value, not medical advice; technical input bounds do not represent safe/recommended intake.
- Amounts are represented in integer tenths of a cup for arithmetic. Invalid, non-finite, blank, negative and malformed values must not create records.
- Recording already-consumed water above the goal remains available. Progress/rewards are capped, not the truthfulness of the log. UI must state that extra intake gives no bonus.
- A goal edit can recognize already-logged intake without requiring another drink. A valid earned reward is never removed or duplicated by undoing or editing the goal.
- Undo affects only the current local day's most recent entry. Midnight changes the current view and never deletes historical logs.
- If storage fails, disclose that changes are unsaved. Unknown future storage versions must remain unmodified/read-only.
- A GitHub Pages deployment can share its origin with the prior water app. Never clear all localStorage or all CacheStorage entries, and never intercept unrelated application paths.
- Kiro-authored scaffolding and repair work must be distinguished from final-review changes. Only mark tests, browser results, publishing and submission complete after each actually occurs.
