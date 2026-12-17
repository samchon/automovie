import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { PrepareHumanBase } from "./PrepareHumanBase";

/** Prepare the entered stance before reading the occurrence's live outcomes. */
export const prepareHumanEnteredWithTail: PrepareHumanBase =
  prepareBuiltinMotion<string>(
    (): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
      AutoMovieMotionCompiler.human<string>({
        type: "human",
        timing: { type: "prepared", index: 0 },
        base: { type: "entered", props: {} },
        parts: [],
        tail: { type: "prepared", index: 0 },
        policy: {},
      }),
  );
