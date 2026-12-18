# packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.fireRifle

## @evidence ../../../../../../packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.fireRifle

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/firearm/rifle/AutoMovieMotionHumanRifle.ts#AutoMovieMotionHumanRifle.fireRifle #faf7427 Opened the method, discharge, fail, wield, lay and performLayered.ts. -->

Motion template for one trigger press on a shouldered rifle. Paths are under `packages/motions/src/`. It declares press, break, launch, recoil and hold phases with the aim and recoil poses of `internal/rifle-drill/RIFLE_DRILL_POSES.ts#RIFLE_DRILL_POSES`, the round's `loose` when a shot is given, and, for a seeded or drawn outcome, a `rate` or the caller's chance that replaces the press with the failed one. It runs `internal/layered-action/performLayered.ts#performLayered`; the chance is drawn and the motion computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
