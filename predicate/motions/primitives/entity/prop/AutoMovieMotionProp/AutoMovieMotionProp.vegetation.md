# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetation

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetation

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetation #2f74f48 Opened AutoMovieMotionProp.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for a single unrigged branch, stalk or grass blade in wind. It declares a `sway` travel that places the branch at its base and direction with its material.

It calls nothing. The bending shape under the wind is computed by the Motion compiler, `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels` under `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
