# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.roll

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.roll

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.roll #4ad98aa Opened AutoMovieMotionProp.ts and prepareMovements.ts. -->

Motion primitive for a ball, barrel or wheel released onto a plane. It declares a `rigid` body with a `round` shape of the authored radius, gyration and optional axis, on the authored surface.

It calls nothing. Slip, the `rolling` cue, friction and `rest` are computed by the compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `rigid` case yet.
