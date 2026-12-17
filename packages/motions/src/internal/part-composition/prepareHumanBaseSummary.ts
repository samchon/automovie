import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { PrepareHumanBase } from "./PrepareHumanBase";

/** Publish one prepared base on its realized span with the occurrence's events, cuts and yields. */
export const prepareHumanBaseSummary: PrepareHumanBase =
  prepareBuiltinMotion<string>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "summary", index: 0 },
        base: { type: "prepared", index: 0 },
        parts: [],
        policy: {},
      }),
  );
