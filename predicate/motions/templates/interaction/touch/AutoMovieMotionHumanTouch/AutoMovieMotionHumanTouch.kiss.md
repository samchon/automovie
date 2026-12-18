# packages/motions/src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.kiss

## @evidence ../../../../../../packages/motions/src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.kiss

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.kiss #86d2e99 Read the template, both playing functions and the kiss constants in full. -->

Motion template. `kiss` returns a prepared-action result from `packages/motions/src/internal/kiss/playKiss.ts#playKiss`. A kiss on a region declares the phases of `packages/motions/src/internal/kiss/timeKiss.ts#timeKiss` and a mouth goal from `packages/motions/src/internal/kiss/bringMouth.ts#bringMouth`; a hand kiss goes to `packages/motions/src/internal/kiss/playKissHand.ts#playKissHand`, which shares one `kissHand` meeting through Meeting and presents the hand with Reach. The 0.6 s hold and 30 degree head turn are provisional declarations; the compiler computes the lean, the turn and the contact.
