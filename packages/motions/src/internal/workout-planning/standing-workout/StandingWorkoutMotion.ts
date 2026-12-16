import type { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";

/** A compiled standing workout over string-named repetition cues. */
export type StandingWorkoutMotion = ReturnType<typeof AutoMovieMotionCompiler.human<string>>;
