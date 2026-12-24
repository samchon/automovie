import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

import { standGarment } from "./standGarment";

/**
 * Stand every flat piece at its declared place. GarmentCode's bodies all face
 * `+Z`, so a placement is stated toward the wearer's left, up and front.
 *
 * @param left Unit level vector toward the wearer's left.
 * @returns World `XYZ` triples per draw vertex.
 */
export function placeGarment(
  topology: Pick<IAutoMovieGarmentTopology, "flat" | "panels">,
  placements: IAutoMovieGarmentCut["placements"],
  at: IAutoMovieVector3,
  left: IAutoMovieVector3,
): Float64Array {
  const positions: Float64Array = new Float64Array(3 * topology.flat.length);
  for (const [i, { x, y }] of topology.flat.entries()) {
    const [aside, up, before] = standGarment(
      placements[topology.panels[i]!]!,
      x,
      y,
    );
    positions[3 * i] = at.x + aside * left.x - before * left.z;
    positions[3 * i + 1] = at.y + up;
    positions[3 * i + 2] = at.z + aside * left.z + before * left.x;
  }
  return positions;
}
