# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.toppled

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.toppled

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.toppled #386756b Opened AutoMovieMotionProp.ts and prepareMovements.ts. -->

Motion primitive asking which pins a delivery leaves down. It copies the delivery and appends a `toppling` watch over the named pins.

It calls nothing and counts nothing. Which pins fall follows from the simulated delivery, which is the Motion compiler's; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` does not serve `rigid` movements yet.
