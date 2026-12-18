# packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.liftTwoHand

## @evidence ../../../../../../packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.liftTwoHand

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.liftTwoHand #0575331 Read the template and prepareHumanTabletopMove in full. -->

Motion template. `liftTwoHand` returns a prepared-action result in which `packages/motions/src/internal/carrying/prepareHumanTabletopMove.ts#prepareHumanTabletopMove` raises the held prop to the requested world height over the requested seconds, both hands keeping it. The height is a declared frame, not a computed one.
