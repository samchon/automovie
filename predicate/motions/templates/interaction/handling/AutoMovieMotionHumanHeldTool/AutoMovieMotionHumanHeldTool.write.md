# packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHeldTool.ts#AutoMovieMotionHumanHeldTool.write

## @evidence ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHeldTool.ts#AutoMovieMotionHumanHeldTool.write

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHeldTool.ts#AutoMovieMotionHumanHeldTool.write #2e5e515 Read the template and prepareHeldToolWritingAction in full. -->

Motion template. `write` returns a prepared-action result from `packages/motions/src/internal/surface-writing/prepareHeldToolWritingAction.ts#prepareHeldToolWritingAction`, which declares a phase per segment and a `traceAlong` of the pen tip through the authored vertices on the paper frame with a custody carry. The only edit to the points is setting the mark's height to the paper; the compiler times and follows the path.
