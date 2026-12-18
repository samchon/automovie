# packages/motions/src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.climbStairs

## @evidence ../../../../../../packages/motions/src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.climbStairs

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/terrain/AutoMovieMotionHumanTerrain.ts#AutoMovieMotionHumanTerrain.climbStairs #29bd556 Read the method and performStairClimb. -->

Motion template. It composes climbing a flight and settling on the last tread. `packages/motions/src/internal/terrain/performStairClimb.ts#performStairClimb` declares the `stepClimb` with `AutoMovieMotionHumanStep.climb`, times two phases by `AutoMovieMotionHumanStep.climbing`, and yields the arm that holds no rail. The compiler's `prepareStairClimb` and `timeHumanStairs` compute the steps and cadence.
