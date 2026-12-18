# packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prepare

## @evidence ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prepare

<!-- @evidenceReview ../../../../../../packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prepare #7cba257 Read the whole class and compileMotionFilm.ts. -->

Entry that asks for a film. It returns a result carrying the performance, with the compiler's errors and warnings. It constructs the class, whose constructor calls `primitives/compiler/AutoMovieMotionCompiler.ts#AutoMovieMotionCompiler.film`; that is `internal/motion-compiler/film/compileMotionFilm.ts#compileMotionFilm`. Paths are under `packages/motions/src/`.

All planning and solving happens in that compiler call, once per construction; this method only sorts the outcome into success or failure.
