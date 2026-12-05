import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IEdge as IAquaticEdgeEdge } from "./IEdge";

/**
 * A world point `out` metres out from the lip over the water (negative: back
 * on the deck), `side` along it and `up` above it.
 */
export function prepareAt(
  edge: IAquaticEdgeEdge,
): (out: number, side: number, up: number) => IAutoMovieVector3 {
  return (out: number, side: number, up: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      edge.lip,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(edge.out, out),
          AutoMovieEngineVector3.scale(edge.across, side),
        ),
        { x: 0, y: up, z: 0 },
      ),
    );
}
