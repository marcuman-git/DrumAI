# v1.0.0-rc.9 — unified drummer score editor

## Delivered together

- One input/drop area for PDF, uncompressed MusicXML and DrumMaster chart JSON. MusicXML offers percussion-part selection and a validated preview before replacing the working score. Invalid files leave it unchanged. Existing limits apply: PDF/JSON 20 MB, MusicXML 8 MB, up to 256 bars.
- PDF opens its original rendered page beside the score. The reader stays available while editing; analysis tools are expandable below the original. On smaller screens the comparison stacks vertically. Filename/page/crop references still require choosing the matching local PDF after reload; PDF bytes are not saved or sent anywhere.
- A new Score editor tab displays the complete applied chart as an editable staff. Click or keyboard-select a visible note/rest to inspect it. Drag notes horizontally by sixteenth slots or use Alt-arrow nudges; finer positions and supported durations are editable in the inspector.
- Add, delete, move, resize, copy and change note/rest voices. Note insertion and resizing split silence as necessary. Notes are never silently overwritten; a rest inserted over a note is rejected. Gaps remain covered by silent rests. Unsupported timing, overlap and broken ties block the entire operation.
- Common inspector controls: instrument, onset, duration, note/rest and ghost/normal/accent. Expand advanced controls for R/L, written dynamics, ramps, flam/drag, rolls, articulations and adjacent ties. Explicit outgoing-tie detachment requires checking the affected next-bar notes. Note drafts are staged until Apply; changing selection discards an unapplied draft.
- Multi-bar copy, paste after the current bar, duplication/repetition (1/2/4/8 copies), deletion and blank-bar insertion. Internal copied ties survive; new boundaries become fresh strikes. Source pages and labels are retained as pending references. Different named PDF sources cannot be pasted together. Structural edits reset the practice range/pickup and enforce meter/tempo/capacity validity.
- Voice-specific range edits: ghost/normal/accent, right/left/alternating sticking, remove strokes, and onset quantization to quarter/eighth/sixteenth/32nd/64th subdivisions. Durations remain intact; conflicts reject the complete batch. Each range operation is one chart Undo step.
- Source-review navigation: next unreviewed bar, compare the current bar or selected event against its source, and mark a checked range Reviewed or Uncertain. Verification is bound to the selected content. Editing notes, an equal-length meter or source tempo invalidates older review status.
- PDF detection drafts can create or append a score directly from the new editor after explicit confirmation against the original. The existing single-line, full-staff and multi-page collection tools remain available. Recognition is tentative, not guaranteed automatic transcription; uncertain identity or timing still needs correction.
- Quick practice for the selected bars using rc8 playback, looping, backing alignment and training. Save edited score keeps its identity. Edits use the existing bounded auto-workspace save and 50-step chart history; clipboard and unapplied note drafts are visit-specific.
- Export edited chart JSON, reviewed MusicXML and a self-contained printable score HTML. Open the HTML and use Print / Save as PDF to create a printable PDF; the original PDF file is not rewritten. MusicXML export requires duration-reviewed bars. Editing a legacy grid bar makes its sixteenth timing explicit; check those durations before exporting.
- Editor shortcuts: Ctrl/Cmd Z undo, Shift Z or Y redo, C/V copy/paste the selected bars inside the editor, D duplicate the range, Delete remove the selection, Alt arrows nudge. Shift-click bar headers to select a range. Text controls keep their normal shortcuts.

## Use

1. Song Practice → Drum Chart → Score editor.
2. Choose/drop a PDF, MusicXML or chart JSON. Confirm structured imports. A PDF opens the original first; analyze/crop it and check its draft before creating/appending a score.
3. Click notes/rests, edit in the inspector and Apply. Use range tools for repeated passages. Undo restores applied operations.
4. Compare and mark reviewed bars, then Save edited score, export, or Practice selected bars.

## Scope and compatibility

Existing supported meters, mixed meter, tempo maps, bounded navigation, rolls, grace notes and tie rules are retained. This release does not add compressed MXL, Guitar Pro parsing, arbitrary tuplets, automatic full-book PDF transcription, pitch-preserving backing time stretch or rewriting the source PDF. Existing chart JSON schema 1 remains compatible. Older review signatures on explicitly metered/tempo-mapped bars may become Pending once; notes and references are retained.

No application dependencies were added. All three GitHub workflows are included and remain manual-only. Upload the complete file inventory over rc8, preserving paths; run Full Tests manually after upload, then Deploy manually. Keep validation artifacts outside app source.

## Verification

628 unit tests across 175 files, 13 Chromium browser tests, production build and source-regression guards pass. Browser checks include XML import, note editing, drag/nudge, repeats and Undo, PDF rendering without invented transcription, printable/MusicXML downloads, keyboard copy/paste, mobile fit and rc8 backing/audio regressions. Lint: 0 errors, 34 existing warnings. Physical MIDI/microphone and listening calibration remain device-specific. The PDF/browser demonstrations use an original synthetic reference; source fixtures do not establish general OCR accuracy.
