# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.bake

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.bake

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.bake #4ef3769 Opened AutoMovieMotionProp.ts and prepareMovements.ts. -->

Motion primitive for a released ball running into loose targets on a playing surface. It declares a `rigid` movement with the fixed surface, the moving ball, the targets and the floor, ending the authored duration after the release.

Despite its name it bakes nothing: it calls its nested `placed`, which maps a deck body into a rigid body declaration, and `level`. The end second is the authored release plus duration, the same window restated. Collisions are computed by the compiler; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` has no `rigid` case yet.
