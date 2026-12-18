# packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanJumping.ts#AutoMovieMotionHumanJumping.jump

## @evidence ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanJumping.ts#AutoMovieMotionHumanJumping.jump

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanJumping.ts#AutoMovieMotionHumanJumping.jump #565b00e Read the method, performJump, declareJumpTurns and the jump constants. -->

Motion template. It composes a leap from one foot to a mark: a `flightTakeoff` base, a `flight` part and a `flightLand` part over push, flight, absorb and rise phases. It calls `packages/motions/src/internal/jump/performJump.ts#performJump`, which declares the parts with `AutoMovieMotionHumanFlight`, `floorPoint` and `declareJumpTurns` (signs of the somersault count) and reads the stored `JUMP_*` durations, apex and arch values, all provisional. The compiler computes push velocity, trajectory and landing.
