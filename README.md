# rc10 backing audio repair

For an already uploaded rc10, replace src/features/song-practice/SongBackingTrack.tsx and add src/features/song-practice/SongBackingTrack.test.tsx at those exact paths. Then manually run Full Tests.

Fixes a duplicate audio decode overwriting alignment edits and interrupted project decoding during React Strict Mode effect replay. No dependency change is needed for this repair.
