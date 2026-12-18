# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanRest.ts#AutoMovieMotionHumanRest.rest

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanRest.ts#AutoMovieMotionHumanRest.rest

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanRest.ts#AutoMovieMotionHumanRest.rest #2b1263f Opened the method, rest.ts, declareRestHands.ts, declareRestArm.ts, REST_PLACEMENT.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template resting the hands on the body. Paths are under `packages/motions/src/`. `internal/rest-placement/rest.ts#rest` picks the clock and groups from the two named places, stating the arms with `internal/rest-placement/declareRestHands.ts#declareRestHands` and `internal/rest-placement/declareRestArm.ts#declareRestArm` (goals, elbows and hand shapes as data), and passes them to `internal/rest-placement/REST_PLACEMENT.ts#REST_PLACEMENT`, built by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The compiler reaches the hands in `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`; nothing is solved here.
