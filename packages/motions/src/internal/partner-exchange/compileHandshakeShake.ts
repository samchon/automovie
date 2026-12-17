import type { IAutoMovieMotionHumanPartEntered } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import type { HandshakeShakePhase } from "./HandshakeShakePhase";

/** Compile the shaking arm over the entered support. */
export function compileHandshakeShake(
  entered: IAutoMovieMotionHumanPartEntered["props"],
): ReturnType<typeof AutoMovieMotionCompiler.human<HandshakeShakePhase, "gripClosed" | "release">> {
  return prepareBuiltinMotion<HandshakeShakePhase, "gripClosed" | "release">(() =>
    AutoMovieMotionCompiler.human<HandshakeShakePhase, "gripClosed" | "release">({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: { type: "entered", props: entered },
      parts: [{ type: "prepared", index: 0 }],
      policy: { family: "handshake" },
    }),
  );
}
