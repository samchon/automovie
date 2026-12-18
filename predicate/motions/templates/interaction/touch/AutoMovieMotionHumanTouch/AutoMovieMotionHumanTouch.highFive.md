# packages/motions/src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.highFive

## @evidence ../../../../../../packages/motions/src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.highFive

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.highFive #0c4afc8 Read the template and its playing function in full. -->

Motion template. `highFive` returns a prepared-action result from `packages/motions/src/internal/partner-contact/playHighFive.ts#playHighFive`. It assigns the two roles by subject order, shares a meeting whose kind comes from `packages/motions/src/internal/partner-contact/HIGH_FIVE_KINDS.ts#HIGH_FIVE_KINDS` (or `toast` when a prop is carried), and declares wait, approach, meet and rebound phases with Reach, Hand and Custody operands. The half-hand straight stretch is provisional. Meeting point, dwell, travel times and arm motion are compiled, not calculated here.
