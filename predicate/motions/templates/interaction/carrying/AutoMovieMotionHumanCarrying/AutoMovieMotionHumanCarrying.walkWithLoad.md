# packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.walkWithLoad

## @evidence ../../../../../../packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.walkWithLoad

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/carrying/AutoMovieMotionHumanCarrying.ts#AutoMovieMotionHumanCarrying.walkWithLoad #91ca2f6 Read the template and prepareHumanLoadedWalk in full. -->

Motion template. `walkWithLoad` returns a prepared-action result from `packages/motions/src/internal/carrying/prepareHumanLoadedWalk.ts#prepareHumanLoadedWalk`, which declares a travel with a load share of 0.1 by default and, per way of holding (one hand, hip, two hands, push), the arm or custody operands, a trunk lean-into and the channels yielded to other actions. Pace, lean and arm solutions are the compiler's.
