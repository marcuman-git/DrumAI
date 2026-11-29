# Current release: v1.0.0-rc.9

See [RC9_IMPROVEMENTS.md](RC9_IMPROVEMENTS.md). Current checks: 628 unit tests, 13 Chromium browser tests, production build and source guards pass. All GitHub workflows remain manual-only. Earlier release notes below retain their historical scope.

# Current release: v1.0.0-rc.8

See [RC8_IMPROVEMENTS.md](RC8_IMPROVEMENTS.md). Current verification: 612 unit tests, eight Chromium browser tests, production build and source-regression guards pass. All GitHub workflows are manual-only. Physical MIDI/microphone/audio verification remains device-specific. Earlier release notes below retain their historical scope and checks.

# Testing

Run `npm ci`, `npm run test:unit`, and `npm run build`. Browser tests: `npx playwright install --with-deps chromium`, then `npm run test:e2e`. Existing GitHub Actions and Docker workflows remain available; upload the entire release before running them.

The source regression report runs from the repository root: `node tools/realSourceRecognitionBenchmark.mjs REAL_SOURCE_VALIDATION.json`. These labelled-source crops and rendering scales measure covered cases; they do not establish general transcription accuracy. Expanded rest scanning has a separate unit regression using previously examined Baba crops; these cases are development data for that mode.

Verify advanced MusicXML round trips, triplet/fine timing, simultaneous voices, grace/articulation metadata, repeat endings and fractional meter conversion. Verify old charts still load, structural edits preserve source references, and unapplied review edits require confirmation.

Check full backup export/restore, malformed imports, unrelated storage exclusion and transaction failure recovery. Keep the automatic safety copy when testing replacement restores. Compare profile, libraries, chart notes and history after reloading.

Before stable release, complete `RELEASE_READINESS.md`: physical audio, microphone, MIDI hotplug/latency, navigation cleanup, browser/mobile accessibility, offline launch and update behavior. Device-free tests cannot certify those checks.

## Rc4 playback alignment

Run `npm run test:unit`, `npm run build` and `npm run test:e2e` after the complete upload. See `PLAYBACK_ALIGNMENT.md` for screenshot-specific, imported timing, mute/grace, source and mobile checks. Browser launch needs the Playwright Chromium Linux dependencies; local rc4 browser execution was blocked by libatk-1.0.so.0. Unit audio tests verify scheduling, not physical loudspeaker output.

## Rc5 continuous drummer score

See `DRUMMER_SCORE.md`. The updated browser regression checks the mobile score, excerpt, loop range, note selection, zoom and Play/Stop. Unit tests isolate automatic workspace storage between tests; new persistence tests verify restore within a test. Local browser launch is blocked by missing Linux runtime libraries.

## Rc6 Snare Studies

Run the full unit/build/browser suites after uploading every file. See `SNARE_STUDIES.md` for meter, roll/grace, cancellation, confirmed-progress, backup and transfer checks. The browser suite now also checks the study player and compound-meter transfer boundary; local launch is blocked by unavailable Linux runtime libraries.


## v1.0.0-rc.7

See [RC7_IMPROVEMENTS.md](RC7_IMPROVEMENTS.md) for the six integrated drummer workflow improvements, supported scope and verification limits.


All three GitHub Actions workflows are manual-only (`workflow_dispatch`). After uploading the complete release, open Actions, select Fast Checks or Full Tests, and click Run workflow. Start deployment separately when ready. Future releases must preserve manual-only triggers.


## rc10 update

See [RC10_IMPROVEMENTS.md](RC10_IMPROVEMENTS.md) for the complete score-to-practice workflow, supported formats/rhythms and practical limits. GitHub Full Tests and Deploy remain manual-only. The rc10 upgrade adds fflate; upload package.json and package-lock.json together with every listed source file.
