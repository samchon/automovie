# packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryBox

## @evidence ../../../../../../packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryBox

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryBox #4b06162 Read the template and prepareHumanCarryWalk in full. -->

Motion template. `carryBox` returns a prepared-action result from `packages/motions/src/internal/carrying/prepareHumanCarryWalk.ts#prepareHumanCarryWalk` with type `box`, so the walking custody share keeps the box's attitude with the hands. The walk's length and both arms are computed by the compiler.
