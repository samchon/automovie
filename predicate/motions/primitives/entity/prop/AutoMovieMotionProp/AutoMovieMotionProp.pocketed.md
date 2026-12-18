# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.pocketed

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.pocketed

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.pocketed #f31b163 Opened AutoMovieMotionProp.ts and prepareMovements.ts. -->

Motion primitive asking which balls drop into pockets or a cup. It appends a `crossing` watch of the named balls through the mouths to the shot.

It calls no function. Detecting a crossing needs the simulated path, so it is the compiler's; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `rigid` service yet.
