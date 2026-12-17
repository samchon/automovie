import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * The carried roll and its traced path over the entered support, decisive
 * once wrapped. A refused carry publishes only the support and the carry.
 * Each occurrence binds its cuts.
 */
export const prepareBandageWrapping: ReturnType<
  typeof AutoMovieMotionCompiler.human<"wrap" | "wrapped">
> = prepareBuiltinMotion<"wrap" | "wrapped">(() =>
  AutoMovieMotionCompiler.human<"wrap" | "wrapped">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [
      // The hand that holds the roll keeps it round the limb.
      { type: "input", operation: "custodyCarry", index: 0, stopOnRefusal: true },
      { type: "input", operation: "traceAlong", index: 1 },
    ],
    policy: { decisive: "wrapped", family: "wrapBandage" },
  }),
);
