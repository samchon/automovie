import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import { turnDirection } from "./turnDirection";

/**
 * Read how far a world point is from the line about which a link turns, or from the
 * origin of the link when it turns about more than one line.
 *
 * @param scratch Three numbers.
 */
export function readLever(
  { line }: AutoMoviePhysicsClearancePreparing.ILink,
  link: number,
  places: Float64Array,
  x: number,
  y: number,
  z: number,
  scratch: Float64Array,
): number {
  const at: number = 7 * link;
  const dx: number = x -
    places[at]!, dy: number = y -
    places[at +
    1]!, dz: number = z -
    places[at +
    2]!;
  if (line === null) return AutoMovieGeometryMath.hypot(dx, dy, dz);
  turnDirection(places, at, 1, line.x, line.y, line.z, scratch);
  const ax: number = scratch[0]!, ay: number = scratch[1]!, az: number = scratch[2]!;
  return AutoMovieGeometryMath.hypot(
    dy * az - dz * ay,
    dz * ax - dx * az,
    dx * ay - dy * ax,
  );
}
