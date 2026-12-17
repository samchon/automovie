import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The guided dose over the entered support, decisive once tipped. Each occurrence binds its cuts. */
export const prepareMedicineDose: ReturnType<
  typeof AutoMovieMotionCompiler.human<"raise" | "atLips" | "tipped" | "lower">
> = prepareBuiltinMotion<"raise" | "atLips" | "tipped" | "lower">(() =>
  AutoMovieMotionCompiler.human<"raise" | "atLips" | "tipped" | "lower">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [{ type: "input", operation: "custodyMove", index: 0 }],
    policy: { decisive: "tipped" },
  }),
);
