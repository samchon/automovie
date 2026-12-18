# packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.aim

## @evidence ../../../../../packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.aim

<!-- @evidenceReview ../../../../../packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.aim #3294cd6 Opened the method, stock, arm, opposite, layOnLine.ts, sightLine.ts and CROSSBOW_POSES.ts. -->

Motion template that brings a held crossbow to the line of aim or ready carriage. Paths are under `packages/motions/src/`. It declares raise and hold phases, the stock's butt-to-rail axis laid by `internal/aimed-line/layOnLine.ts#layOnLine` on `internal/aimed-line/sightLine.ts#sightLine` at the pose of `internal/siege/CROSSBOW_POSES.ts#CROSSBOW_POSES`, and the hand's carry, and runs `internal/layered-action/performLayered.ts#performLayered`. The arm is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
