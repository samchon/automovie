# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.patSurface

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.patSurface

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.patSurface #685a60e Opened the method and playTouch.ts. -->

Motion template for patting a surface. It adds the kind `pat` and the palm effector to the parameters and calls the template `AutoMovieMotionHumanTouch.touch`, whose composition `packages/motions/src/internal/touch-contact/playTouch.ts#playTouch` states the travel, the repeated stroke, the dwell and the return as declarations from the touch primitives. No contact, path or time is computed here; the compiler solves them when it prepares those operands.
