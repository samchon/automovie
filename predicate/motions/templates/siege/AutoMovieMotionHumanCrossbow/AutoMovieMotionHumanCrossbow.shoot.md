# packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.shoot

## @evidence ../../../../../packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.shoot

<!-- @evidenceReview ../../../../../packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.shoot #e847707 Opened the method, stock, arm, opposite, layOnLine.ts, sightLine.ts and CROSSBOW_POSES.ts. -->

Motion template for one crossbow shot. Paths are under `packages/motions/src/`. It declares press, break and risen phases, goals from `internal/aimed-line/layOnLine.ts#layOnLine` through the aim and recoil poses of `internal/siege/CROSSBOW_POSES.ts#CROSSBOW_POSES` on `internal/aimed-line/sightLine.ts#sightLine`, the hand's carry and, with a bolt, its `loose` along its own line at the caller's speed, and runs `internal/layered-action/performLayered.ts#performLayered`. The motion is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
