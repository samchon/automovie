# packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.present

## @evidence ../../../../../packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.present

<!-- @evidenceReview ../../../../../packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.present #d87fa7c Opened the method, sights, keep, freed, layOnLine.ts, sightLine.ts and FIREARM_POSES.ts. -->

Motion template that brings the handgun to the line of aim or a ready carriage and holds it. Paths are under `packages/motions/src/`. It declares raise and hold phases, the sights as the held axis, a goal from `internal/aimed-line/layOnLine.ts#layOnLine` on `internal/aimed-line/sightLine.ts#sightLine` at the carriage pose of `internal/firearm/FIREARM_POSES.ts#FIREARM_POSES`, the shooting hand's carry and the freed channels, and runs `internal/layered-action/performLayered.ts#performLayered`. The arm that lays the gun is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
