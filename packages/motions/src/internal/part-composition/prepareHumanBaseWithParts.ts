import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { PrepareHumanBase } from "./PrepareHumanBase";

/** Compose a prepared base and two ordered outcomes on its own clock with the occurrence's cuts and decisive event. */
export const prepareHumanBaseWithParts: PrepareHumanBase =
  prepareBuiltinMotion<string>((): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [
        { type: "prepared", index: 1 },
        { type: "prepared", index: 2 },
      ],
      policy: {},
    }),
  );
