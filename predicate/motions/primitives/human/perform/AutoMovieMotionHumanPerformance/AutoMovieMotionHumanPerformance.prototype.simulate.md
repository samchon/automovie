# packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.simulate

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.simulate

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.simulate #83ea806 Read the whole class and createMotionPlayback.ts. -->

Request to bake a physical window. It awaits `internal/motion-compiler/film/simulateMotionFilm.ts#simulateMotionFilm`, a compiler service, through the playback and wraps the returned playback in a new performance over the same input. Paths are under `packages/motions/src/`.

The solve is the compiler's; the method keeps the findings and replaces only the value.
