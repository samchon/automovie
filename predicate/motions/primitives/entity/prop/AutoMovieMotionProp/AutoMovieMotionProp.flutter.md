# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutter

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutter

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.flutter #bfdf1e6 Opened AutoMovieMotionProp.ts and prepareMovements.ts. -->

Motion primitive for a leaf or sheet falling through still air. It declares a `plate` body with the authored chord, thickness, density and turning speed, and a level ground plane.

It calls the private `level` helper. Aerodynamic flutter and the `landing` cue are the compiler's; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` does not serve `rigid` movements yet.
