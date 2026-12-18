# packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.applause

## @evidence ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.applause

<!-- @evidenceReview ../../../../../../../packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.applause #8d09fd5 Opened the method, groupApplause.ts, placeCueTrack.ts, placePulseCues.ts and placeBeatCues.ts. -->

Motion primitive for clapping that may fall into step. It returns a `pulse` cue track per member from `packages/motions/src/internal/group/groupApplause.ts#groupApplause`: the window, seed, key, own rate range of 3.6 to 4.4 Hz, a stagger for all but member zero and the shared 2 Hz beat with its joining chance. No clap time is chosen here; the film compiler draws them through `packages/motions/src/internal/motion-compiler/film/cues/placeCueTrack.ts#placeCueTrack` and `packages/motions/src/internal/motion-compiler/film/cues/placePulseCues.ts#placePulseCues`, which lays the strokes out as beats with `packages/motions/src/internal/motion-compiler/film/cues/placeBeatCues.ts#placeBeatCues`.
