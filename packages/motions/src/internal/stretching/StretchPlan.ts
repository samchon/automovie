import type { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import type { StretchInstant } from "./StretchInstant";

export type StretchPlan = ReturnType<typeof AutoMovieMotionCompiler.human<StretchInstant>>;
