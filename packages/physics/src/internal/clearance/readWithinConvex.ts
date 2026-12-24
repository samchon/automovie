import type { IClearanceConvex } from "./IClearanceConvex";
import type { IClearanceCorners } from "./IClearanceCorners";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { carryPoint } from "./carryPoint";
import { placePoint } from "./placePoint";
import { readMargin } from "./readMargin";
import { turnDirection } from "./turnDirection";
import { writeWitness } from "./writeWitness";

/**
 * Read what is left from a solid to the wall of a convex one around it. The least of a
 * convex solid is at one of its corners, because each side of the wall is flat or
 * bends around it.
 *
 * @param spread Metres by which the corners stand out of the inner solid at most.
 */
export function readWithinConvex(
  inner: IClearanceCorners,
  spread: number,
  atA: number,
  outer: IClearanceConvex,
  atB: number,
  places: Float64Array,
  { spot, point, way }: IClearanceWorkspace,
  out: IClearanceReadout,
): void {
  let least: number = Infinity;
  let corner: number = 0;
  for (let at: number = 0; at < 3 * inner.count; at += 3) {
    carryPoint(places, atA, inner.vertices, at, atB, point);
    const margin: number = readMargin(outer, point, spot);
    if (margin >= least) continue;
    least = margin;
    corner = at;
  }
  carryPoint(places, atA, inner.vertices, corner, atB, point);
  readMargin(outer, point, spot);
  placePoint(places, atA, inner.vertices, corner, point);
  out.near = least - inner.radius;
  out.far = out.near + spread;
  turnDirection(places, atB, 1, spot[1]!, spot[2]!, spot[3]!, way);
  writeWitness(point, way, inner.radius, out.near, out);
}
