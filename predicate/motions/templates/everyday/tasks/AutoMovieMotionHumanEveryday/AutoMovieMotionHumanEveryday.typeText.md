# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.typeText

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.typeText

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.typeText #297d524 Opened the method, everydayTypeText.ts, EVERYDAY_TYPE_TEXT.ts, prepareBuiltinMotion.ts and prepareHumanOperand.ts. -->

Motion template for typing. Paths are under `packages/motions/src/`. `internal/everyday/everydayTypeText.ts#everydayTypeText` states the key presses with the primitive `AutoMovieMotionHumanHand.type` and sizes its one phase by that operand, then runs `internal/everyday/EVERYDAY_TYPE_TEXT.ts#EVERYDAY_TYPE_TEXT`, built by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. Keystroke times and finger paths are the compiler's through `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`; the template computes neither.
