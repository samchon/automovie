# packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationSiblingPose

## @evidence ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationSiblingPose

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.vegetationSiblingPose #b04d0f6 Opened AutoMovieMotionProp.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for several branches and twigs of one fixed plant in one wind. It declares the placement, one `sway` travel over the authored branches, and the window.

It calls no function. Coupled bending of the branches is solved by the Motion compiler in `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, from `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
