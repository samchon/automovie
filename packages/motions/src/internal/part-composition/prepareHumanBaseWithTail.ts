import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { PrepareHumanBase } from "./PrepareHumanBase";

/** Read the prepared base before collecting the occurrence's ordered outcomes. */
export const prepareHumanBaseWithTail: PrepareHumanBase =
  prepareBuiltinMotion<string>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "prepared", index: 0 },
        parts: [],
        tail: { type: "prepared", index: 0 },
        policy: {},
      }),
  );
