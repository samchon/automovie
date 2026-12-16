import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/**
 * Bring each named hand's held site to its frame over the entered posture.
 * Bind one row per bringing hand in the first group: the hand's reach, then
 * its custody.
 */
export const prepareHeldSiteBring: ReturnType<
  typeof AutoMovieMotionCompiler.human<"bring" | "brought">
> = prepareBuiltinMotion<"bring" | "brought">(() =>
  AutoMovieMotionCompiler.human<"bring" | "brought">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [],
    each: { index: 0, operations: ["reachArm", "custodyCarry"] },
    policy: { decisive: "brought" },
  }),
);
