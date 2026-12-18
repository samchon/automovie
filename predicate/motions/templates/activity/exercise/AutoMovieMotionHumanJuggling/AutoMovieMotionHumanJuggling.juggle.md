# packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanJuggling.ts#AutoMovieMotionHumanJuggling.juggle

## @evidence ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanJuggling.ts#AutoMovieMotionHumanJuggling.juggle

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanJuggling.ts#AutoMovieMotionHumanJuggling.juggle #2063442 Read the method, performLayered, JUGGLING_CUTS and AutoMovieMotionHumanCustody.juggle. -->

Motion template for siteswap juggling. It declares a `prepare` and a `juggling` phase from the authored seconds, one limb operand through `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.juggle` starting at `juggling`, and the stored `JUGGLING_CUTS`, then calls `packages/motions/src/internal/layered-action/performLayered.ts#performLayered`. Throw times, hand paths and flights are computed by the compiler's juggle service.
