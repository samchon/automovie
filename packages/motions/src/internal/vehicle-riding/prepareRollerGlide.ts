import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Keep only the realized span on a refused glide, without planned push events. */
export const prepareRollerGlide: ReturnType<typeof prepareBuiltinMotion<"leftPush" | "rightPush" | "coast">> =
  prepareBuiltinMotion<"leftPush" | "rightPush" | "coast">(() =>
    AutoMovieMotionCompiler.human<"leftPush" | "rightPush" | "coast">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "input", operation: "glide", index: 0 },
      parts: [],
      onBaseFailure: { events: "none" },
      policy: { decisive: "leftPush" },
    }),
  );
