import type { IAutoMovieGarmentCut } from "@automovie/interface";

import type { GarmentPoint } from "./GarmentPoint";

/**
 * Where a point of a flat piece stands, in the garment's frame.
 *
 * @reference GarmentCode d449629979 (MIT), `pygarment/meshgen/boxmeshgen.py`,
 *   `rot_trans_vertex`.
 */
export function standGarment(
  { pivot, translation, turn }: IAutoMovieGarmentCut.IPlacement,
  x: number,
  y: number,
): GarmentPoint {
  const yaw: number = turn.y * Math.PI / 180;
  const pitch: number = (turn.x ?? 0) * Math.PI / 180;
  const roll: number = turn.z * Math.PI / 180;
  const across: number = (x - pivot.x) * Math.cos(yaw);
  const out: number = -(x - pivot.x) * Math.sin(yaw);
  const up: number = (y - pivot.y) * Math.cos(pitch) - out * Math.sin(pitch);
  return [
    translation.x + across * Math.cos(roll) - up * Math.sin(roll),
    translation.y + across * Math.sin(roll) + up * Math.cos(roll),
    translation.z + (y - pivot.y) * Math.sin(pitch) + out * Math.cos(pitch),
  ];
}
