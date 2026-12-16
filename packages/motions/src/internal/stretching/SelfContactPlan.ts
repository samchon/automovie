import type { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import type { SelfContactInstant } from "./SelfContactInstant";

export type SelfContactPlan = ReturnType<typeof AutoMovieMotionCompiler.human<SelfContactInstant>>;
