import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Let each named hand's load down to its hanging place and keep the prop held,
 * over the entered support. Bind one row per loaded hand in the first group:
 * the hand's reach, then its custody. The caller binds its own cuts.
 */
export const prepareHangingCarry: ReturnType<
  typeof AutoMovieMotionCompiler.human<"settle" | "settled">
> = prepareBuiltinMotion<"settle" | "settled">(() =>
  AutoMovieMotionCompiler.human<"settle" | "settled">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [],
    each: { index: 0, operations: ["reachArm", "custodyCarry"] },
    policy: { overlay: true, decisive: "settled" },
  }),
);
