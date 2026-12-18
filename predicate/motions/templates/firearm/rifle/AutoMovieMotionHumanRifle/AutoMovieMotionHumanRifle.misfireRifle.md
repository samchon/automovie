# packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.misfireRifle

## @evidence ../../../../../../packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.misfireRifle

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.misfireRifle #6a9f702 Opened the method, fail, wield, lay and performLayered.ts. -->

Motion template for a press whose cap fails. Paths are under `packages/motions/src/`. It declares a press and a `misfire` phase with the dipped and aimed poses of `internal/rifle-drill/RIFLE_DRILL_POSES.ts#RIFLE_DRILL_POSES` and no recoil, and runs `internal/layered-action/performLayered.ts#performLayered`. The motion is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
