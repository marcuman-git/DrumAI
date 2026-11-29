# Rc7 drummer workflow improvements

Six opportunities are implemented together:

1. Single-line / lineless snare PDF review: crop one bar, scan stemmed heads, select real heads or manually add missed ones, review onsets/durations/rests, sticking and rolls, then send a checked draft with source references. Unknown duration hints require an explicit choice. This is a bounded proposal detector, not automatic book transcription; hollow heads, text, extra rows and weak scans require manual review.
2. Persistent R/L sticking and measured-roll counts in reviewed song events, notation, JSON and MusicXML. Compressed rolls expand to timed playback strokes while highlighting their written head instead of an empty grid cell.
3. Full-song 2/4, 3/4, 4/4, 5/4, 6/8, 7/8, 9/8 and 12/8, including mixed meter, per-bar editing, timing offsets and MusicXML tempo maps. BPM represents quarter notes; global tempo scales the imported map. Edits that would truncate notes or break ties are rejected.
4. Written pp through ff dynamics and bar-scoped crescendo/diminuendo ramps affect score display and playback. Conventional cross-bar MusicXML hairpins currently require manual preparation and are explicitly rejected.
5. Bounded MusicXML D.C./D.S., Fine and labelled To Coda navigation, materialized as playable source-labelled bars. One explicit return is supported; ambiguous or missing targets are blocked. Playback expansion has 256-bar and 512-iteration limits.
6. Snare-study MIDI/microphone onset review: offset correction, monotonic stroke matching, missing/extra hits, roll/grace intervals and relative MIDI accent velocity. Independent offset verification is required before saving calibrated results. Timing review covers the first 512 scheduled strokes; exceeding 1,024 captured hits blocks saving. Microphone onsets can merge rapid strokes or capture speaker bleed; MIDI is preferred. This cannot verify hand identity, grip or technique.

No dependencies were added. Upload every file in UPLOAD_FILES.md together over the complete repaired rc6 app. Existing charts retain their default 4/4 behavior. Back up practice data before upgrading.

Validation: unit tests and production build run locally. Browser execution is blocked by unavailable Chromium runtime libraries in this environment. Physical MIDI, microphone, latency calibration and audible playback have not been certified here. Development source fixtures do not establish full-book recognition accuracy.


## Included GitHub Actions update

Fast Checks, Full Tests and GitHub Pages deployment use only `workflow_dispatch`. Uploading or pushing files and opening pull requests do not start them. Run them yourself from Actions → select workflow → Run workflow. Upload the workflow files first, on the default branch, then finish the release before starting tests or deployment. Existing queued runs may need cancellation. This rc7 bundle replaces the separate manual-workflows update.
