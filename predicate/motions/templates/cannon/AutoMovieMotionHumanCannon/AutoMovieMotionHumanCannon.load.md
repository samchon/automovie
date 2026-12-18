# packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.load

## @evidence ../../../../../packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.load

<!-- @evidenceReview ../../../../../packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.load #2374b7e Opened the method, putDown in AutoMovieMotionHumanHandling.ts, prepareHumanPutDown.ts and PUT_DOWN.ts. -->

Motion template that sets the held charge in the muzzle and lets it go. Paths are under `packages/motions/src/`. It states the muzzle socket destination and forwards to `templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDown`, declared through `internal/put-down/prepareHumanPutDown.ts#prepareHumanPutDown` and `internal/put-down/PUT_DOWN.ts#PUT_DOWN`. The motion is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
