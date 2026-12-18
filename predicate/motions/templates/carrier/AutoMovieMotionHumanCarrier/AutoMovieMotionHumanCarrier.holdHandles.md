# packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.holdHandles

## @evidence ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.holdHandles

<!-- @evidenceReview ../../../../../packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.holdHandles #203c2ed Opened the method, handleGrip.ts and CARRIED_HANDS.ts. -->

Motion template that keeps both hands on a carrier's handles through a hold. Paths are under `packages/motions/src/`. It declares reach, held and let-go phases from the caller's duration and transition, two grips from `internal/carrier/handleGrip.ts#handleGrip`, and runs `internal/carrier/CARRIED_HANDS.ts#CARRIED_HANDS`, an overlay over the entered walk. The reaches and grips on the moving handles are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
