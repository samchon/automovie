# packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.instants

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.instants

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.instants #0bb66b0 Opened the method, placeInstantCues.ts and placeCueTrack.ts. -->

Motion primitive for a track of another source's published instants. It forwards the source and kept labels to `packages/motions/src/internal/motion-compiler/film/cues/placeInstantCues.ts#placeInstantCues`, the compiler service that filters the instants by label and orders them through `orderCues`.

No second is derived: every time is one the source already published. The primitive computes nothing.
