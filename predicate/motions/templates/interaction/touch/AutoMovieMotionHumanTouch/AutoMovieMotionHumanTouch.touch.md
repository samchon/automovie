# packages/motions/src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.touch

## @evidence ../../../../../../packages/motions/src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.touch

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.touch #1ad6c78 Read the template and its playing function in full. -->

Motion template. `touch` returns a prepared-action result from `packages/motions/src/internal/touch-contact/playTouch.ts#playTouch`. It selects the kind's row in `packages/motions/src/internal/touch-contact/TOUCH_STROKES.ts#TOUCH_STROKES` and the hand surface, then declares reach, stroke, dwell and return phases with arm, finger, carry and balance operands from the Reach, Hand, Custody, Balance and Repeat primitives. Its only arithmetic is the repetition count times seconds; contact, joints and travel times are left to the compiler. The amounts in the stroke table are provisional apart from the 5 cm/s stroking speed it attributes to Loken et al. 2009.
