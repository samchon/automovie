# packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.foldTowel

## @evidence ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.foldTowel

<!-- @evidenceReview ../../../../../../packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTextile.ts#AutoMovieMotionHumanTextile.foldTowel #7fe7385 Opened the method, handleTextile.ts, performLayered.ts, AutoMovieMotionHumanGrip.ts and prepareHumanOperand.ts. -->

Motion template for folding a soft towel in two strokes. Paths are under `packages/motions/src/`. The method names the `lifted` and `folded` arrivals from the caller's strokes and hands them to `internal/textile-actions/handleTextile.ts#handleTextile`. That helper states one `gripOn` declaration per hand through `primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.on`, which only tags its properties, and a fixed phase list whose lengths are the caller's seconds. It runs `internal/layered-action/performLayered.ts#performLayered`, whose layered composition is built by `internal/motion-compiler/prepareBuiltinMotion.ts#prepareBuiltinMotion`. The reaches and the material contacts are computed by `internal/motion-compiler/composition/prepareHumanOperand.ts#prepareHumanOperand`.
