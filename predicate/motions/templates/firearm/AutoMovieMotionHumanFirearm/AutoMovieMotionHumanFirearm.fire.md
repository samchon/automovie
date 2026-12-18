# packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.fire

## @evidence ../../../../../packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.fire

<!-- @evidenceReview ../../../../../packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.fire #968ad96 Opened the method, sights, keep, freed, layOnLine.ts, sightLine.ts and FIREARM_POSES.ts. -->

Motion template for one handgun shot. Paths are under `packages/motions/src/`. It declares press, break, launch and risen phases (the launch phase only with a lock time), three goals from `internal/aimed-line/layOnLine.ts#layOnLine` through the aim and recoil poses of `internal/firearm/FIREARM_POSES.ts#FIREARM_POSES` on `internal/aimed-line/sightLine.ts#sightLine`, the hand's carry and, with a shot, the round's `loose` from the muzzle, and runs `internal/layered-action/performLayered.ts#performLayered`. The arm and the round's departure are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
