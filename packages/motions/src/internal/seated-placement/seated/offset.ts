import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IRest } from "./IRest";

/**
 * The seat socket's offset from the root at rest, metres.
 * Parameter body: The body.
 * Returns: The offset.
 */
export function offset(body: IRest): IAutoMovieVector3 {
  return AutoMovieEngineVector3.add(
    body.rest[AutoMovieEngineBoneIndex.hips]!,
    body.surfaces.sockets.seat.point,
  );
}
