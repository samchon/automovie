import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** The cradle over the entered support, decisive once held. Each occurrence binds its cuts. */
export const prepareInfantHold: ReturnType<
  typeof AutoMovieMotionCompiler.human<"approach" | "held" | "relax">
> = prepareBuiltinMotion<"approach" | "held" | "relax">(
  (): ReturnType<typeof AutoMovieMotionCompiler.human<"approach" | "held" | "relax">> =>
    AutoMovieMotionCompiler.human<"approach" | "held" | "relax">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: {} },
      parts: [{ type: "input", operation: "custodyCradle", index: 0 }],
      policy: { decisive: "held", family: "holdInfant" },
    }),
);
