import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearancePart } from "./IClearancePart";
import type { IClearanceSolid } from "./IClearanceSolid";
import type { IRoundForm } from "./IRoundForm";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { centreDifference } from "./centreDifference";
import { findOwnAxes } from "./findOwnAxes";
import { gatherClearanceSolids } from "./gatherClearanceSolids";
import { lowerSum } from "./lowerSum";
import { packSurface } from "./packSurface";
import { upperHypot3 } from "./upperHypot3";
import { upperSum } from "./upperSum";

/**
 * Take the solids of one link for a proof.
 *
 * A surface of triangles gives the corners of the box around it, because its own ones
 * would be too many to go through at every step. A ground gives no such points, since it
 * may end nowhere below and stands in the world wherever its link is.
 *
 * @param slack Metres of the proof. Request an eighth per cylinder and
 *   retain its actual excess. Infinity uses the prepared motion enclosure
 *   for an analytic wall without building a finer prism.
 * @param forms Angles and faces that the prisms of one preparation share.
 */
export function prepareClearancePart(
  bodies: AutoMoviePhysicsClearancePreparing.IPrepared,
  link: number,
  slack: number,
  forms?: Map<number, IRoundForm>,
): Omit<IClearancePart, "spins"> {
  const solids: IClearanceSolid[] = gatherClearanceSolids(
    bodies,
    link,
    slack === Infinity ? undefined : slack / 8,
    packSurface,
    forms,
  );
  const ball: Float64Array = bodies.balls.slice(4 * link, 4 * link + 4);
  const hull: number[] = [];
  let projectionError: number = 0;
  let preservedSpan: number = 0;
  const bx: number = ball[0]!;
  const by: number = ball[1]!;
  const bz: number = ball[2]!;
  for (const solid of solids) {
    if (
      solid.type === "ground" ||
      (solid.type === "surface" &&
      solid.solid.kind === "terrain")
    )
      return { link, solids, ball, hull: null, span: 0, axes: null };
    if (solid.type === "surface") {
      projectionError = Infinity;
      for (let corner: number = 0; corner < 8; ++corner) {
        for (let axis: number = 0; axis < 3; ++axis) {
          const high = corner & (1 << axis);
          const value = solid.tree[SURFACE_TREE_HEADER + (high ? 3 : 0) + axis]!;
          const origin = solid.corners.origin?.[axis] ?? 0;
          hull.push(high ? upperSum(origin, value) : lowerSum(origin, value));
        }
        hull.push(0);
      }
    } else {
      const { vertices, radius, reach } = solid.corners;
      // Expand the sweep and lever arm by the solid turn error. Keep the
      // original physical radius for projections at each sampled pose.
      const turnError = solid.corners.turnError ?? 0;
      const growth = upperSum(radius, turnError);
      const offsets = solid.corners.corners ?? solid.corners.offsets;
      const centre = solid.corners.origin ?? solid.corners.centre;
      // Only a rigid core with known feature tolerance can certify
      // a negative endpoint query. Keep the other hulls for bending.
      const error: number = solid.corners.tolerance + solid.spread;
      projectionError = solid.corners.disc !== null || error >= Number.MAX_VALUE
        ? Infinity : Math.max(projectionError, AutoMovieGeometryMath.adjacentFloat64(error, true));
      for (let at: number = 0; at < vertices.length; at += 3)
        hull.push(vertices[at]!, vertices[at + 1]!, vertices[at + 2]!, growth);
      // Preserve local extent relative to the link ball centre even under large local centres (e.g. Y = 2^54).
      let solidSpan: number = 0;
      if (offsets !== undefined) {
        for (let at: number = 0; at < offsets.length; at += 3) {
          const dx: number = centreDifference(centre[0]!, bx, offsets[at]!, 0);
          const dy: number = centreDifference(centre[1]!, by, offsets[at + 1]!, 0);
          const dz: number = centreDifference(centre[2]!, bz, offsets[at + 2]!, 0);
          const d: number = upperHypot3(dx, dy, dz);
          if (d > solidSpan) solidSpan = d;
        }
      } else {
        const centreDist: number = upperHypot3(centre[0]! - bx, centre[1]! - by, centre[2]! - bz);
        solidSpan = upperSum(centreDist, Math.max(0, reach - radius));
      }
      solidSpan = upperSum(solidSpan, turnError);
      if (solidSpan > preservedSpan) preservedSpan = solidSpan;
      // The prism of the proof may stand out a little more than the prepared one.
      if (solid.spread > 0)
        ball[3] = Math.max(
          ball[3]!,
          upperSum(solidSpan, radius),
          furthest(hull.length - (4 * vertices.length) / 3),
        );
    }
  }
  return {
    link,
    solids,
    ball,
    hull: Float64Array.from(hull),
    ...(projectionError < Infinity && { projectionError }),
    span: Math.max(preservedSpan, furthest(0)),
    axes: findOwnAxes(solids),
  };

  /** Outward-rounded greatest distance of the hull points from the ball centre. */
  function furthest(from: number): number {
    let most: number = 0;
    const absBx: number = Math.abs(bx);
    const absBy: number = Math.abs(by);
    const absBz: number = Math.abs(bz);
    for (let at: number = from; at < hull.length; at += 4) {
      const hx: number = hull[at]!;
      const hy: number = hull[at + 1]!;
      const hz: number = hull[at + 2]!;
      const dx: number = hx - bx;
      const dy: number = hy - by;
      const dz: number = hz - bz;
      if (dx === 0 && dy === 0 && dz === 0) continue;
      const scale: number =
        Math.abs(hx) + absBx + Math.abs(hy) + absBy + Math.abs(hz) + absBz;
      const dist: number = upperSum(
        upperHypot3(dx, dy, dz),
        8 * (Number.EPSILON * scale + Number.MIN_VALUE),
      );
      if (dist > most) most = dist;
    }
    return most;
  }
}
