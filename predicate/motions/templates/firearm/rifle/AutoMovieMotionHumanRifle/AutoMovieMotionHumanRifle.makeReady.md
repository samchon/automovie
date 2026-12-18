# packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.makeReady

## @evidence ../../../../../../packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.makeReady

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.makeReady #1e829fa Opened the method, wield, lay, CUTS, layOnLine.ts, sightLine.ts, RIFLE_DRILL_POSES.ts and RIFLE_BLADED_YAW.ts. -->

Motion template that brings a rifle across the chest. Paths are under `packages/motions/src/`. It declares raise and hold phases and the `ready` pose of `internal/rifle-drill/RIFLE_DRILL_POSES.ts#RIFLE_DRILL_POSES` laid on `internal/aimed-line/sightLine.ts#sightLine` by `internal/aimed-line/layOnLine.ts#layOnLine`, a trunk bladed by `internal/rifle-drill/RIFLE_BLADED_YAW.ts#RIFLE_BLADED_YAW`, the trigger hand's carry and the other hand's grip on `foreEnd`, with cuts from `internal/action-cuts/defineHumanCuts.ts#defineHumanCuts`. It runs `internal/layered-action/performLayered.ts#performLayered`; the motion is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
