# packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.roll

## @evidence ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.roll

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.roll #d781842 Read the template, floorRoll and prepareFloorBase. -->

Motion template. It declares a roll over the back in the direction of the parameters, from standing to standing, and returns the prepared action or its findings. It only forwards that direction to `packages/motions/src/internal/floor/floorRoll.ts#floorRoll`, where the phases `crouching`, `tucked`, `over`, `rolled` and `risen` are stated and `packages/motions/src/internal/floor/prepareFloorBase.ts#prepareFloorBase` makes the turn the base. The turn is a `tumble` declaration, unserved by the compiler for now.
