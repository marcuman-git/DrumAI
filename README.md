# DrumMaster AI — v1.0.0-rc.9

A local-first drum practice app with metronome, timing analysis, rudiments, stick control, reading, dictation, independence, grooves, fills, polyrhythm, odd-time, dynamics, speed training, song charts, analytics and a rule-based practice coach.

Rc8 adds guided song setup, named sections and self-confirmed practice progression, aligned local backing audio and focused practice. It corrects the time signature, barlines and playback highlight. See [RC8_IMPROVEMENTS.md](RC8_IMPROVEMENTS.md) for scope and audio limitations.

Rc9 adds a unified PDF/MusicXML/JSON input, continuous staff editing, note inspector, drag/nudge, multi-bar clipboard/repeats, range transformations, source review and printable exports. Start at Song Practice → Score editor. See [RC9_IMPROVEMENTS.md](RC9_IMPROVEMENTS.md) for the combined release and format limits.

## Run

Use a current Node version supported by Vite. Run `npm ci`, then `npm run dev`. Production: `npm run build`, then `npm run preview`. Deploy the generated `dist` folder using the existing Pages workflow. Upload all files in a release together before running CI.

## Score workflow

Load a local PDF, crop a staff, analyze it, review selected noteheads and ambiguous cymbal identities, compare beam/flag evidence, and assign onsets and durations. Fill rests only after checking the source. Use the musical timing resolver to combine note values, connected beams, simultaneous columns and explicit anchors; ambiguous placements remain reviewable. Confirm the reviewed draft before creating or appending a chart. Reviewed grid cells are read-only; edit durations directly. See TIMING_UPDATE.md. Staff previews suppress inactive-voice coverage rests while another instrument plays; shared silence appears once. Explicitly reviewed source rests remain available. See REST_NOTATION_FIX.md. PDF detection is experimental and does not guarantee complete transcription. Keep source PDFs separately; backups preserve references, not PDF bytes.

Charts support 2/4, 3/4, 4/4, 5/4, 6/8, 7/8, 9/8 and 12/8, including mixed meters and tempo maps, up to256 bars, labels, selected sections, looping, pickups, source references, review status and undo/redo. Existing sixteenth-slot grid charts remain compatible. Reviewed events use finer timing for32nds,64ths, dotted values and3:2 triplets. Count-label selection groups grid notation; it never rewrites reviewed durations.

MusicXML imports one mapped percussion part with complete supported-meter bars and per-bar tempo maps. Supported repeats, numbered endings and bounded D.C./D.S./Coda navigation expand to explicit source-labelled bars. Nested repeats, other tuplets, ambiguous navigation and incomplete imported measures require manual preparation. Export requires complete reviewed bars. Files must be uncompressed, without DTD/entities, and below8 MB. Grace groups support flam/drag; listed articulations retain their reviewed identity. Synthesized articulation and35 ms grace spacing approximate performance.

## Data and recovery

Training data stays in browser storage. New users start with no earned progress. MIDI requires a supported browser and a connected device; microphone access requires a secure context and permission. The coach derives suggestions from local practice evidence and does not claim unmeasured accuracy. Cloud accounts, community sync and a hosted generative coach are outside this local release.

Analytics contains two backup flows: the compatible history/journal merge backup, and full-app backup covering profile, preferences, charts, saved exercises, playlists, records and adaptive plans. Full restore previews replacements, downloads a safety copy first and merges history by ID. Reload after restoring. Backups can contain private practice and journal data. Browser storage can be cleared by the browser; keep exported copies.

The installed PWA caches the app after a successful online visit. Local PDFs must be selected again. An available update waits for a reload action; stop playback and save first. Installation availability depends on browser support.

## Release status

This is a release candidate. Automated validation is recorded in `RELEASE_READINESS.md`. Hardware microphone/MIDI accuracy, audible output and supported-browser/mobile/offline checks must pass before a stable v1.0 label. Recognition limitations remain visible and editable.

Playback alignment and the five combined review improvements are described in `PLAYBACK_ALIGNMENT.md`.

Song Practice now opens a continuous drummer score with direct navigation, loop selection, remembered workspace and selected percussion-track MusicXML import. See `DRUMMER_SCORE.md`.

Snare Studies adds single-line reading, sticking, measured rudiments, additional study meters, confirmed progress and compatible Song Practice transfer. See `SNARE_STUDIES.md`.


## v1.0.0-rc.7

See [RC7_IMPROVEMENTS.md](RC7_IMPROVEMENTS.md) for the six integrated drummer workflow improvements, supported scope and verification limits.


## rc10 update

See [RC10_IMPROVEMENTS.md](RC10_IMPROVEMENTS.md) for the complete score-to-practice workflow, supported formats/rhythms and practical limits. GitHub Full Tests and Deploy remain manual-only. The rc10 upgrade adds fflate; upload package.json and package-lock.json together with every listed source file.

## Release rc11

Use [INSTALL_RC11.md](INSTALL_RC11.md) for installation, [RC11_IMPROVEMENTS.md](RC11_IMPROVEMENTS.md) for changes, [RC11_SCOPE.md](RC11_SCOPE.md) for all 54 requested areas and limits, and [RELEASE_CHECKLIST_RC11.md](RELEASE_CHECKLIST_RC11.md) before manually running tests/deployment. Format fidelity is documented in [RC11_INTEROPERABILITY.md](RC11_INTEROPERABILITY.md).
