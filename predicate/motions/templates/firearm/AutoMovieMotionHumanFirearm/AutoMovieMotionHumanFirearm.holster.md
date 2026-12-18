# packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.holster

## @evidence ../../../../../packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.holster

<!-- @evidenceReview ../../../../../packages/motions/src/templates/firearm/AutoMovieMotionHumanFirearm.ts#AutoMovieMotionHumanFirearm.holster #a4121e3 Opened the method, putDown in AutoMovieMotionHumanHandling.ts, prepareHumanPutDown.ts, actWithHolder.ts and PUT_DOWN.ts. -->

Motion template that puts the handgun back in its holster. Paths are under `packages/motions/src/`. It forwards to `templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.putDown`, which declares the destination and the carry, place and release phases through `internal/put-down/prepareHumanPutDown.ts#prepareHumanPutDown`, `internal/prop-custody/actWithHolder.ts#actWithHolder` and `internal/put-down/PUT_DOWN.ts#PUT_DOWN`. The motion is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
