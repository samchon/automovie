# packages/motions/src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.walk

## @evidence ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.walk

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.walk #33d8e96 Read walk, prepareMovements and prepareLeggedMovement, including its refusals. -->

This motion primitive returns an `IAutoMovieMotionMovementLegged` without calling a helper. It declares one walk row with the right foot half a cycle behind the left. The table carries the legs’ follow value and zero hysteresis.

Under `packages/motions/src/internal/motion-compiler/`, `movement/prepareMovements.ts#prepareMovements` dispatches to `movement/prepareLeggedMovement.ts#prepareLeggedMovement`. For a supported trajectory the compiler uses `transport/prepareLeggedTransportBinding.ts#prepareLeggedTransportBinding` for footfall timing and `transport/bindLeggedSupport.ts#bindLeggedSupport` for an attached entity’s support plan.
