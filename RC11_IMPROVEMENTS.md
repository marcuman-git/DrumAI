# DrumMaster AI 1.0.0-rc.11

Rc11 improves the existing local score workflow in the requested order: notation/import data, PDF review and editing, engraving and audio, then assessment and learning. See RC11_SCOPE.md for all 54 requested entries and their implementation boundaries. This release does not certify unrestricted PDF transcription, every MusicXML dialect, physical MIDI hardware or every browser.

## Score, import and editing

- Retain original MusicXML and untouched measures. Expression edits preserve original note metadata; timing edits regenerate the affected measures. Reconcile same-part, same-measure-count imports, explicitly reporting conflicts and retaining local changes.
- Import explicit pickups/irregular measures, tempo changes within measures, bounded 2–32-note tuplets, nested repeats, selected compatible percussion parts and recoverable partial imports. Unresolved measures block playback and MIDI/MusicXML export until reviewed.
- Improve scanned-page contrast, local background handling and isolated single-line staff proposals. Evidence tiers guide review without pretending to be calibrated recognition probabilities.
- Shift/Ctrl-click and Shift-drag staff selection; filter and transform phrases; insert/overwrite/ripple editing, split/merge measures, ties across barlines, rest completion and rhythm/sticking pattern matching.
- Add limb, sticking, rudiment, technique and bar annotations; source-note navigation, publisher head mappings, rehearsal marks and written drum expression.

## Notation and playback

- Adaptive spacing, coordinated simultaneous stems/beams, independent rests, highlighted selections and performance error markers. Window long scores to 24-measure rendering groups.
- Play compact arrangements directly while retaining the source editor. D.C./D.S./Segno/Coda/Fine navigation is bounded to prevent runaway playback.
- Seek selected notes, fractional passage loops, pre-roll, within-measure tempo and held-note timing, gap click, compound pulses, reversed/alternating sticking and gradual guidance removal.
- Backing waveform, drift anchors, contextual pitch-preserving stretching, trim boundaries, optional short segment fades and up to four recording takes.
- Local kit samples, generated three-velocity-layer kit, voice substitution, pan/mix controls and rendered practice WAV export.
- Direct PDF, SVG and PNG notation downloads; manual system/page boundaries, print margins, bars per line, counting/sticking options and layout metadata in MusicXML.

## Projects and practice

- Portable ZIP backups include score, retained PDFs, backing takes, kit samples, alignment, presets, revisions, saved performances, MIDI profiles and book indexes. Check paths, sizes and checksums before explicit restoration.
- Project tags/folders/favourites/setlists, duplicate-score checks, reusable templates and recovery of the previous saved project with files. Browser storage visibility and offline readiness checks.
- MIDI performance recording/replay, timing and velocity summaries, score error markers, progress history and passage recommendations using recent errors and elapsed review intervals.
- MIDI note/channel profiles, reconnect handling, independently verified calibration offsets and a downloadable hardware-validation worksheet.
- Core score controls and counting in English, Spanish and French; high contrast, keyboard selection and editing, touch controls and reduced scrolling motion. Some surrounding interface remains English.
- Local teacher assignment annotations and portable project sharing. No hosted collaboration service is added.

## Installation and release operation

Upload every upgrade file together over rc10, preserving paths. New dependencies require both package.json and package-lock.json. A complete source installation ZIP is also supplied. All three GitHub Actions workflows use only workflow_dispatch: uploading files does not initiate tests or deployment. Start Full Tests and deployment manually after the complete upload.

Consult RELEASE_CHECKLIST_RC11.md before deployment and RC11_SCOPE.md for bounded functionality and remaining validation. Preserve previous releases and project backups for recovery.
