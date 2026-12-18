# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee #8e5fc2c Opened the method, seatedAnkleCross.ts, SEATED_ANKLE_CROSS.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template for resting an ankle on the other knee. Paths are under `packages/motions/src/`. `internal/seated-transitions/seatedAnkleCross.ts#seatedAnkleCross` asks `AutoMovieMotionHumanDominance.foot` for the side, states tempo-scaled lift and return phases and one `reachLeg` goal from the reach primitive, and runs `internal/seated-transitions/SEATED_ANKLE_CROSS.ts#SEATED_ANKLE_CROSS`, which requires a stationary seat and is built by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The leg is solved in `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
