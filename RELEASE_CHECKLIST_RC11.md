# Rc11 release checklist

Read RC11_SCOPE.md and RC11_INTEROPERABILITY.md for the implementation boundary of every requested area. This checklist separates software verification from checks requiring your deployment, files or hardware.

## Verified locally

- [x] TypeScript and production Vite build.
- [x] Fresh complete-package installation with npm ci and a production build.
- [x] 672 unit tests in 183 files.
- [x] 23 Chromium browser workflow tests.
- [x] Original XML retention/edit/reconciliation and bounded project ZIP path/checksum tests.
- [x] Tuplet, pickup, within-measure tempo, hold, split/merge, source timing and MIDI mapping/reconnect regressions.
- [x] Staff Shift-click selection, fractional loop controls and real PDF/SVG/PNG/MIDI downloads.
- [x] Source recognition regression benchmark. Its development/holdout limits are recorded; recognition is experimental.
- [x] Desktop/mobile editor screenshots and printable demonstration using an original synthetic reference.
- [x] Lint has zero errors; existing and new advisory warnings are recorded in verification.
- [x] All three workflows contain only workflow_dispatch triggers.
- [x] Upgrade and complete installation packages have exact file inventories and ZIP integrity checks.
- [x] Installation source excludes dependencies, build/test caches, private configuration and user input files.

## Before uploading to GitHub

- [ ] Export a project backup and keep the working rc10 installation/repair available.
- [ ] Upload the three `.github/workflows/` files first.
- [ ] Upload all files listed in UPLOAD_FILES.md together, preserving destinations. New song-practice files belong in `src/features/song-practice/`.
- [ ] Upload package.json and package-lock.json together. Run `npm ci` after the complete upload; jspdf is added in rc11.
- [ ] Confirm the displayed package version is 1.0.0-rc.11 and no rc10/rc11 source files were left in the wrong folder.
- [ ] Open Actions → Full Tests → Run workflow. Uploads should not start any workflow automatically.
- [ ] Start deployment manually only after Full Tests succeeds.

## Before using your book or score

- [ ] Compare imported rhythms, meter, tempo, sticking, rolls and source references against the original. Resolve every import problem before playback/export.
- [ ] For PDF recognition, review uncertain or unsupported symbols. Verify rests and instrument identities; successful regression fixtures do not prove general transcription accuracy.
- [ ] Re-import an updated MusicXML copy and review reported conflicts. Structural re-import needs manual reconciliation.
- [ ] Export edited MusicXML and MIDI, then open them in your notation program/DAW. Check supported markings, tempos, pickup lengths and regenerated measures.
- [ ] Check source replacement, bookmarks, annotations, preset settings and alternate takes after a portable backup round trip.
- [ ] Test selected-note/fractional loops, count-in, tempo ladders and backing anchors across the full recording. Listen to slowdowns and loop transitions.
- [ ] Check print layout, manual breaks and selected voices on A4/Letter. Direct PDF uses raster notation; SVG remains vector.
- [ ] Save project files, reload, disconnect the network and verify that the installed app and all required local assets remain usable.

## Hardware, browser and accessibility validation

- [ ] Use the MIDI diagnostic worksheet with each real kit/pad/pedal. Record device, browser, mappings, connection/reconnection and pedal actions.
- [ ] Measure latency independently and verify the offset before judging timing. An observed bias alone is not a calibrated device result.
- [ ] Compare velocity/dynamic response and missed/extra/timing markers against a known recorded attempt; replay saved takes.
- [ ] Validate Bluetooth MIDI only where the operating system/browser exposes it.
- [ ] Test your supported browsers, mobile touch controls, keyboard operation and screen reader. Automated coverage here is Chromium, not a compatibility certification.
- [ ] Test long books/dense scores and cancel rendering/recognition tasks. Respect documented local capacity limits.

## Recovery

- [ ] Verify one exported project bundle before relying on it as a backup.
- [ ] Check previous-project checkpoint and chart revision restoration. Keep an external copy of your portable project ZIP.
- [ ] If deployment fails, restore the working rc10 package/repair and rerun the manually triggered workflows.

Optional teacher/student sharing in rc11 is local assignment metadata and portable bundles. Hosted collaboration, full application localization, exhaustive publisher/DAW compatibility and universal scanned-book recognition remain further work, as explicitly recorded in RC11_SCOPE.md.
