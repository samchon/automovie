# packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.slideOnSurface

## @evidence ../../../../../../packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.slideOnSurface

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.slideOnSurface #b0fdd9f Read the template and prepareHumanTabletopMove in full. -->

Motion template. `slideOnSurface` returns a prepared-action result: it declares a proportional frame that moves only the prop's horizontal position to the requested world point, and passes it to `packages/motions/src/internal/carrying/prepareHumanTabletopMove.ts#prepareHumanTabletopMove` as a two-hand custody share that keeps the grips. The compiler computes the path of hands and prop.
