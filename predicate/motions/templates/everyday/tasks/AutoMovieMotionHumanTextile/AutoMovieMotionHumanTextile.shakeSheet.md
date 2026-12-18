# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.shakeSheet

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.shakeSheet

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.shakeSheet #1acdf7e Opened the method, handleTextile.ts, performLayered.ts, AutoMovieMotionHumanGrip.ts and prepareHumanOperand.ts. -->

Motion template for snapping a soft sheet out and catching it. Paths are under `packages/motions/src/`. The method lists the `opened`, `snapped` and `caught` arrivals from the caller's three strokes, with `snapped` decisive, and hands them to `internal/textile-actions/handleTextile.ts#handleTextile`. The helper states a `gripOn` declaration per hand with `primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.on` and phases of the caller's seconds, and runs `internal/layered-action/performLayered.ts#performLayered`, built by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The compiler's `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand` computes the hands' motion; the template computes nothing.
