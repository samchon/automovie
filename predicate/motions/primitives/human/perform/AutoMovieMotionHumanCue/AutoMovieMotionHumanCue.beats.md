# packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.beats

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.beats

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.beats #7397eac Opened the method, placeBeatCues.ts and placeCueTrack.ts. -->

Motion primitive for a beat track. It passes tempo, first beat, count and meter to `packages/motions/src/internal/motion-compiler/film/cues/placeBeatCues.ts#placeBeatCues`.

The compiler service admits the three positive numbers, refuses a track too large to store, and writes each `beat` and each bar's `downbeat`. The method only forwards the authored tempo.
