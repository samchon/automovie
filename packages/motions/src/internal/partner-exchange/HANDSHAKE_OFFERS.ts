import type { AutoMovieHumanSide } from "@automovie/interface";

import { compileHandshakeDecline } from "./compileHandshakeDecline";

/** The offering arm over the entered support, keyed by the arm it releases. */
export const HANDSHAKE_OFFERS: Readonly<Record<AutoMovieHumanSide | "kept", ReturnType<typeof compileHandshakeDecline>>> = {
  kept: compileHandshakeDecline({}, 1),
  left: compileHandshakeDecline({ releaseArm: "left" }, 1),
  right: compileHandshakeDecline({ releaseArm: "right" }, 1),
};
