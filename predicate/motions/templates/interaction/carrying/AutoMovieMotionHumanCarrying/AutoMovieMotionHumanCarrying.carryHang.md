# packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryHang

## @evidence ../../../../../../packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryHang

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.carryHang #fc486ba Read the template and prepareHumanHangingCarry in full. -->

Motion template. `carryHang` returns a prepared-action result from `packages/motions/src/internal/carrying/prepareHumanHangingCarry.ts#prepareHumanHangingCarry`: for each loaded side a `reachArm` to the hang place with a half-breadth tolerance and a custody carry, on a settle phase timed by the farther arm and ending at the given duration. Arm travel and swing tolerance are resolved by the compiler.
