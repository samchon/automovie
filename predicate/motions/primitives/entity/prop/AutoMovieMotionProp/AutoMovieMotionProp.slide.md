# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.slide

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.slide

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.slide #d383ecb Opened AutoMovieMotionProp.ts and prepareMovements.ts. -->

Motion primitive for a prop sliding upright across a plane. It declares a `rigid` body with the `upright` shape, its release and the surface.

It calls no function. Deceleration by friction and the resting pose are the compiler's; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `rigid` movements so far.
