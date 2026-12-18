# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.painClutch

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.painClutch

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanExpression.ts#AutoMovieMotionHumanExpression.painClutch #9dadef4 Opened the method, planHumanPainClutch.ts, PAIN_PROGRAMS.ts, compilePainClutch.ts, preparePainContact.ts and PAIN.ts. -->

Motion template for guarding and clutching a sore area. Paths are under `packages/motions/src/`. The method forwards to `internal/human-expression/planHumanPainClutch.ts#planHumanPainClutch`. It takes the site's composition from `internal/human-expression/PAIN_PROGRAMS.ts#PAIN_PROGRAMS`, made by `internal/human-expression/compilePainClutch.ts#compilePainClutch` from `internal/human-expression/pain-clutch/PAIN.ts#PAIN` through `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`, and states the contact with `internal/human-expression/preparePainContact.ts#preparePainContact`, a `gripOn` or a `handBack` declaration on the chosen side. The guard pose, the hand and its turn are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
