# packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHeldTool.ts#AutoMovieMotionHumanHeldTool.workHeld

## @evidence ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHeldTool.ts#AutoMovieMotionHumanHeldTool.workHeld

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/interaction/handling/AutoMovieMotionHumanHeldTool.ts#AutoMovieMotionHumanHeldTool.workHeld #0f88876 Read the template and prepareHeldToolWorkAction in full. -->

Motion template. `workHeld` returns a prepared-action result from `packages/motions/src/internal/held-prop/prepareHeldToolWorkAction.ts#prepareHeldToolWorkAction`: an optional `custodyMove` to the working pose and a `handDriveHeld` of the tool's joint through squeeze, dwell and release. Digit and joint motion are compiled.
