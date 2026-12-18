# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.wave

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.wave

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.wave #3c1cdc6 Opened the method, groupWave.ts, placeCueTrack.ts and placePassingCues.ts. -->

Motion primitive for a stadium wave. It returns one declared `passing` cue track per member from `packages/motions/src/internal/group/groupWave.ts#groupWave`, each anchored to that member's root with the wave's direction, time, speed (12 m/s unless stated) and width (9 m). No arrival time is computed: the film compiler reads each seat's position and places the cues in `packages/motions/src/internal/motion-compiler/film/cues/placeCueTrack.ts#placeCueTrack` with `packages/motions/src/internal/motion-compiler/film/cues/placePassingCues.ts#placePassingCues`.
