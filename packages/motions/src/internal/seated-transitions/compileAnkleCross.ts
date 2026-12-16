import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Keep the seated entry under the prepared ankle cross, deciding at contact. */
export const compileAnkleCross: ReturnType<
  typeof AutoMovieMotionCompiler.human<"lift" | "ankleContact" | "ankleRelease" | "footDown">
> = prepareBuiltinMotion<"lift" | "ankleContact" | "ankleRelease" | "footDown">(() =>
  AutoMovieMotionCompiler.human<"lift" | "ankleContact" | "ankleRelease" | "footDown">({
    type: "human",
    timing: { type: "prepared", index: 0 },
    base: { type: "entered", props: {} },
    parts: [{ type: "prepared", index: 0 }],
    policy: { family: "crossAnkleOverKnee", decisive: "ankleContact" },
  }),
);
