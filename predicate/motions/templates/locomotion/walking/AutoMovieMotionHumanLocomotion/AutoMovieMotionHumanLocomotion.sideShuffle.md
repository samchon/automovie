# packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.sideShuffle

## @evidence ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.sideShuffle

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.sideShuffle #3e60cd1 Read the method and performSideShuffle. -->

Motion template. It composes a sideways step and close over lead, follow and hold phases of the author's seconds. It calls `packages/motions/src/internal/travel-actions/performSideShuffle.ts#performSideShuffle`, which declares `AutoMovieMotionHumanStep.shuffle` over an entered standing base that requires both feet planted. `packages/motions/src/internal/motion-compiler/composition/compileMotionEntry.ts#compileMotionEntry` admits that requirement and refuses an entry that does not hold it.
