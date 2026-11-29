# v1.0.0-rc.8 — efficient Song Practice

## Score corrections from your screenshot

The compact score now places both time-signature numbers in one column before the notes. Beginning and ending barlines use the actual layout boundaries; the stray full-width barline is removed. One bar stays at a readable bounded width instead of filling a desktop screen. Zoom above 100% can scroll notation horizontally on smaller screens.

Written note heads hold their highlight for their duration, including a measured roll, while a separate thin cursor moves along the score. Continuing quarter notes therefore stay highlighted at the eighth count; actual rests do not highlight the preceding note. The cursor follows browser audio-output timestamps where available, with a reported-latency fallback. Stopped scores remove the playback cursor. This corrects display alignment without adding any drum attacks.

## Guided song setup

Open Set up a song for practice: import local MusicXML, choose and preview the drum part using the existing importer, compare it with the source, confirm review and continue to practice setup. JSON/manual editing and PDF review remain directly accessible. This is an assisted setup flow; PDF uncertainty is not automatically accepted.

## Named sections, saved loops and progression

Select loop bars, open Sections and next practice and name the selected range Verse, Chorus, Fill or another name. Labels remain in saved chart JSON and the workspace; buttons jump to each contiguous named section and enable its loop. Save score keeps the chart identity, backing attachment and practice records. Save as new in the full editor still creates a separate chart.

You can explicitly confirm a clean round or mark a passage difficult. Three confirmed clean rounds at the same tempo suggest +2 BPM; a difficult passage suggests 5 BPM slower. Suggestions respect the chart tempo-map limits and require you to choose Use next practice. Records are bound to the song and unchanged passage content, so edited notes do not inherit old results. A later assessment at a slower tempo supersedes the older difficult assessment. These are self-assessments, not measured timing or technique certification.

## Backing audio aligned to the score

Choose a local audio file, preview it, and mark the recording time matching score slot zero. Set Recording BPM to its native tempo. Play score then schedules audio segments on the same Web Audio clock as chart strokes, respecting the selected position, fractional starts, pickups, count-in, bar lengths, imported tempo maps and loop boundaries. Stop or hiding the tab closes that playback context. Alignment settings are saved per song; audio bytes stay local and must be selected again after reload. Limit: 60 MB encoded audio, 15 minutes and 80 million decoded samples.

Tempo changes resample the backing audio, which changes its pitch. Original pitch is retained at the recording tempo. This release does not provide pitch-preserving time stretch or automatic audio-to-score alignment. Live score-tempo changes are disabled while aligned backing playback runs; between-cycle tempo training is supported. The scheduler keeps its time grid anchored and trims late backing starts to the existing score time rather than shifting later bars.

## Focused practice and efficient rendering

Focus practice hides setup, saved-chart selection, sections, backing controls, mix and training panels while keeping the title, transport, loop and score. The per-song focused view is remembered. With the score focused: Space plays/stops, L toggles looping, F toggles focused practice, arrows select adjacent bars while stopped and Escape exits focused mode. Typing in inputs and activating score buttons keep their normal behavior. Score audits, section calculations and unchanged staff bars are memoized to reduce work while the cursor moves.

Full backup now includes self-confirmed song progression and backing alignment settings. It excludes audio files; keep those separately. Existing charts and JSON schema 1 remain compatible. No application dependencies were added.

## Verification and upload

612 unit tests across 174 files, eight Chromium browser tests, production build and source-regression guards pass. Browser coverage includes desktop/mobile layout, note-duration highlight, focused keyboard controls, clean-round progression, real local WAV decoding, backing-loop offsets and audio duration under resampling. MIDI/microphone has software/mock coverage; physical hardware, perceived latency and room/audio setup still need checking on your device. Source fixtures do not establish general automatic PDF transcription accuracy.

All three GitHub workflows remain manual-only and are included in this package. Upload every file in UPLOAD_FILES.md over the complete repaired rc7 app. Preserve the listed paths. The validation folder is for review and should not be uploaded into app source. Run Full Tests manually after the complete upload, then run Deploy manually.
