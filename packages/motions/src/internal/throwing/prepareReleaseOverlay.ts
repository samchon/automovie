import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { PrepareHumanBase } from "../part-composition/PrepareHumanBase";

/** Compose a prepared base and an ordered outcome list over the carrier, with the occurrence's clock and cuts. */
export const prepareReleaseOverlay: PrepareHumanBase =
  prepareBuiltinMotion<string>((): ReturnType<typeof AutoMovieMotionCompiler.human<string>> =>
    AutoMovieMotionCompiler.human<string>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "prepared", index: 0 },
      parts: [],
      tail: { type: "prepared", index: 0 },
      policy: { overlay: true },
    }),
  );
