# How Kiro was used

HydroGhost was created on December 4, 2026, during Kiroween's submission window. Kiro CLI 3.8.2 ran with Qwen3 Coder Next on Kiro Free. It read the requirements in `.kiro/specs/hydroghost/requirements.md`, tracked implementation tasks, and wrote the original page, CSS, illustration, PWA files, app/domain logic, and unit tests.

A separate QA pass reproduced defects in the initial daily-rollover, reward and undo paths. The second Kiro run used those findings to revise the app, domain, styles, tests, caching and docs. Kiro's shell tool was not granted permission and its completion status is not a test result. Separate review, fixes and execution of tests used other tools; no claim is made that Kiro alone produced or tested the final release.

The older MIT Health Water App inspired the problem area. No code, assets, configuration, private records, or Git history were taken from it. HydroGhost is a separately created web project with no dependencies loaded by the app itself.

The accompanying JSON lines summarize completed file-tool events and record SHA-256 digests of the corresponding retained Kiro run logs. They are summaries, not full conversation exports.
