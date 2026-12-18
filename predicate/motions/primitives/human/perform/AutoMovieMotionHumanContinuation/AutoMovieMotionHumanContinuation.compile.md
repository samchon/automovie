# packages/motions/src/primitives/human/perform/AutoMovieMotionHumanContinuation.ts#AutoMovieMotionHumanContinuation.compile

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanContinuation.ts#AutoMovieMotionHumanContinuation.compile

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanContinuation.ts#AutoMovieMotionHumanContinuation.compile #f467ee9 Opened the method, AutoMovieMotionCompiler.ts, and located continueMotionFilm in createMotionPlayback.ts. -->

Entry that rebuilds a saved take with a replacement suffix. It compiles the source with `packages/motions/src/primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.film` and calls the returned playback's `continue` with the join second, the kept group count and the replacement.

Both are the Motion compiler: `film` is `compileMotionFilm`, and `continue` is `packages/motions/src/internal/motion-compiler/film/continueMotionFilm.ts#continueMotionFilm`. The method chooses no time and computes no motion.
