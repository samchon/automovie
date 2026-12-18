# packages/motions/src/primitives/entity/aquatic/AutoMovieMotionFish.ts#AutoMovieMotionFish.bodyTailPose

## @evidence ../../../../../../packages/motions/src/primitives/entity/aquatic/AutoMovieMotionFish.ts#AutoMovieMotionFish.bodyTailPose

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/aquatic/AutoMovieMotionFish.ts#AutoMovieMotionFish.bodyTailPose #11016d4 Opened AutoMovieMotionFish.ts, prepareEntityMovement.ts and prepareMovementTravels.ts. -->

Motion primitive for the body wave on a fish's own hinges. It puts the root at the authored placement, names the hinges head to tail, and clips the wave to the start and end seconds.

It calls no function. The joint values come from `packages/motions/src/internal/motion-compiler/movement/travel/prepareMovementTravels.ts#prepareMovementTravels`, reached from `packages/motions/src/internal/motion-compiler/movement/prepareEntityMovement.ts#prepareEntityMovement`.
