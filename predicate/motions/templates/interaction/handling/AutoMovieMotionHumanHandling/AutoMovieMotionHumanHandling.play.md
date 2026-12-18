# packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.play

## @evidence ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.play

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.play #1f00d02 Read the template and prepareHumanPlay in full. -->

Motion template. `play` returns a prepared-action result from `packages/motions/src/internal/instrument-performance/prepareHumanPlay.ts#prepareHumanPlay`, which voices the score with `AutoMovieMotionHumanHand.voice`, adds an optional lap or strap support and pedal, and times the approach as a first press. It names operations for the compiler to time and solve; its `pressSites` presses are not yet served by the compiler.
