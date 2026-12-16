import type { AutoMovieHumanSide } from "@automovie/interface";

import { compileHandshakeShake } from "./compileHandshakeShake";

/** The shaking arm over the entered support, keyed by the arm it releases. */
export const HANDSHAKE_SHAKES: Readonly<Record<AutoMovieHumanSide | "kept", ReturnType<typeof compileHandshakeShake>>> = {
  kept: compileHandshakeShake({}),
  left: compileHandshakeShake({ releaseArm: "left" }),
  right: compileHandshakeShake({ releaseArm: "right" }),
};
