import { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import type { IClearanceConvex } from "./IClearanceConvex";
import type { IClearanceCorners } from "./IClearanceCorners";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { carryPoint } from "./carryPoint";
import { placePoint } from "./placePoint";
import { readMargin } from "./readMargin";
import { turnDirection } from "./turnDirection";
import { upperSum } from "./upperSum";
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
  work: IClearanceWorkspace,
  out: IClearanceReadout,
  widerThan: number = -Infinity,
): void {
  if (outer.solid.kind === "sphere") {
    const { sphere, found } = work.separation;
    const wall = outer.corners;
    const { vertices, radius } = inner;
    // The wall margin is the negative of the centre separation with
    // signed radii. Carrying a point into the wall frame first loses
    // translation bits that can decide a breach.
    let corner: number = -1;
    for (let i = 0; i < 3 * inner.count; i += 3) {
      AutoMovieGeometrySeparationOperations.boundSphereSeparation(
        places, atA, places, atB, vertices, i, wall.vertices, 0,
        -radius, wall.radius, sphere, undefined, found,
      );
      if (-sphere.near <= widerThan) {
        out.near = widerThan;
        return;
      }
      if (corner >= 0) {
        if (-sphere.far >= out.far) continue;
        if (-sphere.near > out.near && AutoMovieGeometrySeparationOperations.compareSphereSeparations(
          places, atA, places, atB,
          vertices, i, -radius, wall.vertices, 0, wall.radius,
          vertices, corner, -radius, wall.vertices, 0, wall.radius,
        ) <= 0) continue;
      }
      corner = i;
      out.near = 0 - sphere.far;
      out.far = 0 - sphere.near;
      out.distance = 0 - sphere.distance;
      out.normal.x = 0 - found[0]!;
      out.normal.y = 0 - found[1]!;
      out.normal.z = 0 - found[2]!;
      out.pointA.x = found[4]!;
      out.pointA.y = found[5]!;
      out.pointA.z = found[6]!;
      out.pointB.x = found[7]!;
      out.pointB.y = found[8]!;
      out.pointB.z = found[9]!;
    }
    if (spread > 0) out.far = upperSum(out.far, spread);
    else work.sphereCorner = corner;
    return;
  }
  const { spot, point, way } = work;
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
