# packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.stageCatch

## @evidence ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.stageCatch

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.stageCatch #03466f8 Opened the method and playStageCatch.ts. -->

Motion template for catching a launched ball. Paths are under `packages/motions/src/`. It returns `internal/court-basketball/playStageCatch.ts#playStageCatch`, which declares a one-hand or paired intercept with `AutoMovieMotionHumanIntercept`, asks `AutoMovieMotionHumanIntercept.solve` for the approach length, adds a 1.15 s contact phase and cut tables, and hands the declaration to `internal/layered-action/performLayered.ts#performLayered`.

The interception is solved by the compiler. The template computes nothing.
