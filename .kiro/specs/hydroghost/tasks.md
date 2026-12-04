# HydroGhost implementation and review checklist

## Provenance

- Requirements were prepared before the actual Kiro run.
- Kiro CLI / Qwen3 Coder Next produced the initial application and a subsequent repair pass.
- Final review corrected remaining defects and refined the presentation. The final version is collaborative AI-assisted work, not exclusively Kiro-authored.
- No source, assets, data, or Git history from Health Water App were reused.
- Do not fabricate historical commits, Kiro actions, user tests, or deployment/submission status.

## Implemented and locally verified — December 4, 2026

- [x] Standalone English static application with no runtime dependencies.
- [x] Editable whole-cup goal and validated quick/custom logging.
- [x] Custom cup precision of one decimal; stable integer-tenths arithmetic.
- [x] Exact recorded total is retained above goal, without extra reward/progress benefits.
- [x] Three visual ghost states and a single persistent collectible per local goal-day.
- [x] Honest reward transition after adding water; no duplicate on undo/replay/goal edits.
- [x] Undo latest current-day entry only, never silently removing previous-day history.
- [x] Today's history and explicit, visible empty states.
- [x] Local-day progress selection and nondestructive midnight/focus refresh.
- [x] Versioned atomic storage record; defensive shape/date/number validation.
- [x] Storage write failures visibly reported instead of false success.
- [x] Unsupported future saved-data version kept read-only and unmodified.
- [x] Own-prefix cache cleanup only; no origin-wide storage or cache deletion.
- [x] Static shell reload offline after successful initial worker installation.
- [x] Relative asset URLs suitable for a GitHub Pages subdirectory.
- [x] Mobile/desktop violet-and-aqua presentation with original SVG/CSS ghost, moon, potion, and pumpkin.
- [x] Accessible labels, keyboard operation, live feedback and current ARIA progress.
- [x] Reduced-motion rule overrides all animation/transition declarations.
- [x] No automatic prompts to drink beyond goal and no coercive streak penalties.
- [x] No account, analytics, remote fonts, backend, payment, or AWS resource.
- [x] MIT license and runnable HTTP-server instructions; no misleading `file://` instructions.
- [x] 36 genuine Node assertions/tests passed with explicit fake Storage injection.
- [x] Independent local Chromium QA passed 12 scenarios, with no application page errors or external app requests observed.

## Outside the verified MVP / handled separately

- [ ] Publish and then verify the public source and live deployment.
- [ ] Physical Android/iOS use, installability, and assistive-technology acceptance.
- [ ] Sanitized public development evidence, final screenshot/video delivery, and final contest materials.
- [ ] Owner review and explicit authorization before final contest submission.

Not implemented: prior-day history browsing, backups/export, cloud sync, native Android package, reminders, payments, clinical recommendations, or a social leaderboard. Retained local historical records and earned collectibles should not be confused with a full history browsing interface.
