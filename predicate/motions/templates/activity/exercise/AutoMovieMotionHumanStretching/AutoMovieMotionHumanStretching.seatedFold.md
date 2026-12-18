# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.seatedFold

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanStretching.ts#AutoMovieMotionHumanStretching.seatedFold

Motion template for the long-sit forward fold. `packages/motions/src/internal/stretching/floorFold.ts#floorFold` builds one folded body shape from the authored bend angles with both knees straight, and declares a seated `AutoMovieMotionHumanBase.support` bearing the seat and both heels, keyed at `reached` and `release`. It states cuts with `defineHumanCuts` and returns the prepared result of `performLayered`; the compiler fits the fold.
