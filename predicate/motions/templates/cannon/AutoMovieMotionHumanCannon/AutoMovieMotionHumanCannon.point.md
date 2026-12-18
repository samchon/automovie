# packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.point

## @evidence ../../../../../packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.point

<!-- @evidenceReview ../../../../../packages/motions/src/templates/cannon/AutoMovieMotionHumanCannon.ts#AutoMovieMotionHumanCannon.point #b4fe0af Opened the method, operate, prepareHumanOperation.ts, declareHumanMechanism.ts, touch and playTouch.ts. -->

Motion template that points the field gun. Paths are under `packages/motions/src/`. Elevating is a `knob` turn forwarded to `primitives/affordance/AutoMovieMotionHumanAffordance.ts#AutoMovieMotionHumanAffordance.operate`, declared by `internal/affordance/prepareHumanOperation.ts#prepareHumanOperation` with `internal/affordance/declareHumanMechanism.ts#declareHumanMechanism`; traversing is a held grip forwarded to `templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.touch`. The motion is computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
