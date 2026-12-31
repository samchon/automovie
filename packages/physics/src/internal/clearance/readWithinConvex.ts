import { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";

import type { IClearanceConvex } from "./IClearanceConvex";
import type { IClearanceReadout } from "./IClearanceReadout";
import type { IClearanceSurface } from "./IClearanceSurface";
import type { IClearanceWorkspace } from "./IClearanceWorkspace";
import { projectSlabCorner } from "./projectSlabCorner";
import { projectHullCorner } from "./projectHullCorner";
import { upperSum } from "./upperSum";

const ZERO = new Float64Array(3);

/**
 * Read what is left from a solid to the wall of a convex one around it. The least of a
 * convex solid is at one of its corners, because each side of the wall is flat or
 * bends around it.
 *
 * @param widerThan Another wall's margin. At or below it only an upper bound is needed.
 */
export function readWithinConvex(
  body: IClearanceConvex | IClearanceSurface,
  atA: number,
  outer: IClearanceConvex,
  atB: number,
  places: Float64Array,
  work: IClearanceWorkspace,
  out: IClearanceReadout,
  widerThan: number = -Infinity,
): void {
  const { solid } = outer;
  const { sphere, found } = work.separation;
  const inner = body.corners;
  const spread = body.type === "convex" ? body.spread : 0;
  const { radius } = inner;
  const offsets = inner.source ?? inner.corners ?? (inner.count > 1 ? inner.offsets : undefined);
  const vertices = offsets ?? inner.vertices;
  const centre = offsets ? inner.origin ?? inner.centre : undefined;
  const mesh = body.type === "surface" && body.solid.kind === "mesh" && body.tree.source
    ? { solid: body.solid, order: body.tree.source } : undefined;
  const q = mesh?.solid.transform.rotation;
  const turns = q ? Float64Array.of(q.x, q.y, q.z, q.w) : inner.turns;
  const wall = outer.corners;
  let chosen: AutoMovieGeometrySeparationOperations.ISeparationGap | undefined;
  for (let i = 0; i < 3 * inner.count; i += 3) {
    const index = mesh ? 3 * mesh.solid.indices[mesh.order[Math.floor(i / 9)]! + i / 3 % 3]! : i;
    const points = mesh ? mesh.solid.positions : vertices;
    let gap: AutoMovieGeometrySeparationOperations.ISeparationGap | undefined;
    // A plane projection gives the margin itself. A projection onto
    // an axis or centre gives its negative with a signed inner radius.
    let direct = solid.kind === "hull" && wall.count > 2;
    const point = wall.count === 1 && solid.kind !== "box" && solid.kind !== "cylinder";
    if (point) {
      gap = AutoMovieGeometrySeparationOperations.boundSphereSeparation(
        places, atA, places, atB, points, index, wall.source ?? wall.corners ?? wall.vertices, 0,
        -radius, wall.radius, sphere, undefined, found, centre, wall.origin, -widerThan, turns, wall.turns,
      );
    } else {
      const vertex = points.subarray(index, index + 3);
      let projection: AutoMovieGeometrySeparationOperations.ISphereSeparationGrid | undefined;
      if (solid.kind === "box" || solid.kind === "cylinder") {
        ({ projection, direct } = projectSlabCorner(solid, vertex, centre, radius, places, atA, atB, turns));
      } else if (direct) {
        projection = projectHullCorner(wall, vertex, centre, radius, places, atA, atB, turns);
      } else {
        const { source: _source, turns: _turns, ...segment } = wall;
        projection = AutoMovieGeometrySeparationOperations.projectSphereCore(
          wall, places, atB, { ...segment, count: 1, corners: vertex, origin: centre ?? ZERO, radius: -radius,
            ...(turns && { source: vertex, turns }) }, places, atA, true,
        );
      }
      if (!projection) {
        out.near = -Infinity;
        out.far = Infinity;
        out.exhausted = true;
        out.distance = out.near;
        return;
      }
      AutoMovieGeometrySeparationOperations.roundSeparationGrid(projection, sphere, direct ? Infinity : -widerThan, found);
      if (sphere.near !== sphere.far) gap = projection;
    }
    const near = direct ? sphere.near : 0 - sphere.far;
    const far = direct ? sphere.far : 0 - sphere.near;
    if (far <= widerThan) {
      out.near = widerThan;
      out.far = widerThan;
      return;
    }
    if (i > 0 && near >= out.far) continue;
    if (gap && !direct) gap = {
      squared: gap.squared, scale: gap.scale, denominator: gap.denominator,
      interior: !gap.interior, radius: -gap.radius,
    };
    if (i > 0 && far > out.near && gap && chosen && AutoMovieGeometrySeparationOperations.compareSeparationGaps(gap, chosen) >= 0)
      continue;
    chosen = gap;
    out.near = near;
    out.far = far;
    out.distance = direct ? sphere.distance : 0 - sphere.distance;
    out.normal.x = direct ? found[0]! : 0 - found[0]!;
    out.normal.y = direct ? found[1]! : 0 - found[1]!;
    out.normal.z = direct ? found[2]! : 0 - found[2]!;
    out.pointA.x = found[4]!;
    out.pointA.y = found[5]!;
    out.pointA.z = found[6]!;
    out.pointB.x = found[7]!;
    out.pointB.y = found[8]!;
    out.pointB.z = found[9]!;
  }
  if (spread > 0) out.far = upperSum(out.far, spread);
  else work.trialGap = chosen;
}
