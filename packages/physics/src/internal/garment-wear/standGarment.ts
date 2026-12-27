import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieGarmentCut } from "@automovie/interface";

import type { GarmentPoint } from "./GarmentPoint";

/**
 * Where a point of a flat piece stands, in the garment's frame.
 *
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode):
 *   placing flat panel points into the garment frame by pivot rotation and translation
 */
export function standGarment(
  { pivot, translation, turn }: IAutoMovieGarmentCut.IPlacement,
  x: number,
  y: number,
): GarmentPoint {
  const yaw: number = turn.y * Math.PI / 180;
  const pitch: number = (turn.x ?? 0) * Math.PI / 180;
  const roll: number = turn.z * Math.PI / 180;
  const across: number = (x - pivot.x) * AutoMovieGeometryMath.cos(yaw);
  const out: number = -(x - pivot.x) * AutoMovieGeometryMath.sin(yaw);
  const up: number = (y -
    pivot.y) * AutoMovieGeometryMath.cos(pitch) -
    out * AutoMovieGeometryMath.sin(pitch);
  return [
    translation.x + across * AutoMovieGeometryMath.cos(roll) - up * AutoMovieGeometryMath.sin(roll),
    translation.y + across * AutoMovieGeometryMath.sin(roll) + up * AutoMovieGeometryMath.cos(roll),
    translation.z + (y - pivot.y) * AutoMovieGeometryMath.sin(pitch) + out * AutoMovieGeometryMath.cos(pitch),
  ];
}
