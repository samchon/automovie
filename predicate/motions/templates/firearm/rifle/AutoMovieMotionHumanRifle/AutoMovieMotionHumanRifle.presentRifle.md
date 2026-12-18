# packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.presentRifle

## @evidence ../../../../../../packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.presentRifle

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.presentRifle #2e239d0 Opened the method, wield, lay, layOnLine.ts, sightLine.ts and RIFLE_DRILL_POSES.ts. -->

Motion template that seats the rifle's butt in the shoulder and lays the barrel on the target. Paths are under `packages/motions/src/`. It declares aim and hold phases and the `aim` pose of `internal/rifle-drill/RIFLE_DRILL_POSES.ts#RIFLE_DRILL_POSES` on `internal/aimed-line/sightLine.ts#sightLine` by `internal/aimed-line/layOnLine.ts#layOnLine`, with the two-hand and bladed-trunk declaration shared by the drill, and runs `internal/layered-action/performLayered.ts#performLayered`. The motion is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
