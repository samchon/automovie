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
 * @param widerThan Another wall's margin. At or below it only an upper bound is needed.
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
  widerThan: number = -Infinity,
): void {
  let least: number = Infinity;
  let corner: number = 0;
  let x: number = 0, y: number = 0, z: number = 0;
  for (let at: number = 0; at < 3 * inner.count; at += 3) {
    carryPoint(places, atA, inner.vertices, at, atB, point);
    const margin: number = readMargin(
      outer,
      point,
      spot,
      inner.radius,
      widerThan,
    );
    if (margin - inner.radius <= widerThan) {
      out.near = widerThan;
      return;
    }
    if (margin >= least) continue;
    least = margin;
    corner = at;
    x = spot[1]!;
    y = spot[2]!;
    z = spot[3]!;
  }
  placePoint(places, atA, inner.vertices, corner, point);
  out.near = least - inner.radius;
  out.far = out.near + spread;
  turnDirection(places, atB, 1, x, y, z, way);
  writeWitness(point, way, inner.radius, out.near, out);
}
