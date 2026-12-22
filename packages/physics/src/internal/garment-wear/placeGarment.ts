import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Stand every flat piece at its declared place.
 *
 * GarmentCode d449629979 (MIT), `pygarment/meshgen/boxmeshgen.py`,
 * `rot_trans_vertex`. Its bodies all face `+Z`, so a placement is stated toward
 * the wearer's left, up and front.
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
    const { pivot, translation, turn } = placements[topology.panels[i]!]!;
    const yaw: number = turn.y * Math.PI / 180;
    const pitch: number = (turn.x ?? 0) * Math.PI / 180;
    const roll: number = turn.z * Math.PI / 180;
    const across: number = (x - pivot.x) * Math.cos(yaw);
    const out: number = -(x - pivot.x) * Math.sin(yaw);
    const up: number = (y - pivot.y) * Math.cos(pitch) - out * Math.sin(pitch);
    const aside: number = translation.x + across * Math.cos(roll) - up * Math.sin(roll);
    const before: number = translation.z + (y - pivot.y) * Math.sin(pitch) + out * Math.cos(pitch);
    positions[3 * i] = at.x + aside * left.x - before * left.z;
    positions[3 * i + 1] = at.y + translation.y + across * Math.sin(roll) + up * Math.cos(roll);
    positions[3 * i + 2] = at.z + aside * left.z + before * left.x;
  }
  return positions;
}
