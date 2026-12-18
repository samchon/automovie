# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationPose

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationPose

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationPose #b05cb89 Opened AutoMovieMotionProp.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for bending one branch hinge of a fixed plant. It wraps the link and branch in a one-element list.

It calls `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationSiblingPose`, which builds the entity declaration. Hinge angles in the wind are computed by `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, reached from `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
