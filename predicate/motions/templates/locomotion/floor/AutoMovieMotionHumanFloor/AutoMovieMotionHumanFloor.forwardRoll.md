# packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.forwardRoll

## @evidence ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.forwardRoll

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.forwardRoll #241e80b Read the template, floorRoll, the roll and tumble primitives and prepareHumanOperand. -->

Motion template. It declares a forward roll from standing back to standing, as `packages/motions/src/internal/floor/floorRoll.ts#floorRoll` with the direction `forward`, and returns the prepared action or its findings. That function states fixed crouch and turn ranges and the part from `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.roll`, which is a `tumble` declaration. No service for `tumble` exists in `packages/motions/src/internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`, so the roll is refused today.
