# packages/motions/src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.walk

## @evidence ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.walk

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.walk #90732b5 Opened AutoMovieMotionBird.ts and prepareMovements.ts. -->

Motion primitive for a bird walking on two planted feet. It returns an `IAutoMovieMotionMovementLegged` whose table holds the species' measured walk row, the two effectors with the right half a stride behind the left, and no gait changes.

It calls no function. The half phase and zero hysteresis are the two-footed walk's own law, not values taken from a body or scene. Footfalls, root travel and leg poses are the Motion compiler's; `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` hands a `legged` movement to `packages/motions/src/internal/motion-compiler/movement/prepareLeggedMovement.ts#prepareLeggedMovement`.
