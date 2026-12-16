import type { IAutoMovieMotionHumanPartEntered } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Compile a declined handshake over the entered support, with the offering arm when `count` is 1. */
export function compileHandshakeDecline(
  entered: IAutoMovieMotionHumanPartEntered["props"],
  count: 0 | 1,
): ReturnType<typeof AutoMovieMotionCompiler.human<"approach" | "ready" | "relax">> {
  return prepareBuiltinMotion<"approach" | "ready" | "relax">(() =>
    AutoMovieMotionCompiler.human<"approach" | "ready" | "relax">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: entered },
      parts: count === 0 ? [] : [{ type: "prepared", index: 0 }],
      policy: { family: "handshake" },
    }),
  );
}
