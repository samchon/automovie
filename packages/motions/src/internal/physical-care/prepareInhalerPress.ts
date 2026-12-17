import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Resolve the actuator finger only over a successful movement of the held prop. */
export const prepareInhalerPress: ReturnType<
  typeof AutoMovieMotionCompiler.human<"raise" | "sealed" | "actuated" | "lower">
> = prepareBuiltinMotion<"raise" | "sealed" | "actuated" | "lower">(() =>
  AutoMovieMotionCompiler.human<"raise" | "sealed" | "actuated" | "lower">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [
      { type: "prepared", index: 0 },
      { type: "input", operation: "handSequence", index: 0, over: [1] },
    ],
    policy: { decisive: "actuated" },
  }),
);
