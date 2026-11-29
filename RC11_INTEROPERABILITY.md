# Rc11 interchange and limits

| Format/path | Retained | Limits and correction path |
|---|---|---|
| Unchanged MusicXML | Original document, metadata, unselected parts and original markings | Imported XML is retained; an unchanged export returns it intact. |
| Expression-only edits | Original note and unrelated lyrics/markings/layout | Supported dynamics, sticking and technical annotations are patched. Compare in the source application. |
| Timing/structural edits | Unchanged measures and document metadata where source mapping remains valid | Changed measures are regenerated. Original beams, unsupported local markings and simultaneous part separation may require correction. Edited merged percussion parts are regenerated as one percussion part. |
| Re-import | Local corrections, annotations and practice settings | Same selected part and measure count only. Structural reconciliation is rejected rather than guessing identities. |
| MusicXML import | Compatible selected percussion parts, pickups, irregular lengths, supported tuplets, tempos, bounded repeats/navigation | Conflicting same-voice notes, incompatible parts, unsupported nested tuplet gaps or complex combinations need preparation. Partial recovery is explicit and blocks export/play until reviewed. |
| MIDI | GM percussion attacks, velocities, written lengths, supported tempo map | Type 0/1, channel 10 input. Notation semantics, lyrics and source PDF links do not travel in MIDI. Exact export rejects tuplet combinations exceeding MIDI's resolution limit. |
| Portable project ZIP | Local score/files/alignment/presets/revisions/bookmarks/device profiles/performance takes | 100 MB archive/file total, bounded manifest and file counts. Restoration overwrites the confirmed project identity. Browser installation and external credentials are excluded. |
| PDF recognition | Source image, candidate evidence, review corrections and retained references | Experimental proposals require manual review. Single-line recognition is a review path, not universal automatic transcription. Source links work for retained/reviewed coordinates. |
| PDF/PNG notation | Rendered score, selected passage and supported markings | Direct PDF embeds raster notation; SVG remains vector. PNG size is bounded; long scores should use PDF or smaller passages. |
| Practice WAV | Reference kit timing, mix, custom sounds, selected bars | Up to ten minutes. Export is reference kit audio, not a mastered backing-track mix. |

Automated browser validation uses Chromium. Exported MusicXML/MIDI should be checked with the notation programs and DAWs you use: this environment does not provide those applications or connected physical kits. The hardware worksheet is a validation aid, not a hardware certification.

Interface translation currently covers core score controls and counting in English, Spanish and French. Complete application localization and exhaustive assistive-technology testing remain future work. Layout improves the existing staff renderer; publication-grade collision resolution for every dense multi-voice score is not claimed. Compact written navigation and repeat plans have bounded support; arbitrary overlapping navigation/repeat plans need preparation.
