# packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.loadBolt

## @evidence ../../../../../packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.loadBolt

<!-- @evidenceReview ../../../../../packages/motions/src/templates/siege/AutoMovieMotionHumanCrossbow.ts#AutoMovieMotionHumanCrossbow.loadBolt #74c3c5b Opened the method, putDown in AutoMovieMotionHumanHandling.ts, prepareHumanPutDown.ts and PUT_DOWN.ts. -->

Motion template that lays a held bolt on the crossbow's nock. Paths are under `packages/motions/src/`. It forwards to `templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDown` with a destination on the `nock` socket through `internal/put-down/prepareHumanPutDown.ts#prepareHumanPutDown` and `internal/put-down/PUT_DOWN.ts#PUT_DOWN`. The motion is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
