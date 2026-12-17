import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { SelectiveSetDownPhase } from "./SelectiveSetDownPhase";

/** One hand gathers two items and sets one down, the other kept in the palm. */
export const SELECTIVE_SET_DOWN: ReturnType<
  typeof AutoMovieMotionCompiler.human<SelectiveSetDownPhase>
> = prepareBuiltinMotion<SelectiveSetDownPhase>(() =>
  AutoMovieMotionCompiler.human<SelectiveSetDownPhase>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [{ type: "inputs", index: 0 }],
    policy: { decisive: "settled" },
  }),
);
