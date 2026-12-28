import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IRegionReach } from "./IRegionReach";
import type { ISupportOutline } from "./ISupportOutline";
import type { ISupportRegion } from "./ISupportRegion";
import type { ISupportRegionProps } from "./ISupportRegionProps";
import type { IUnbalancedSupport } from "./IUnbalancedSupport";
import { SUPPORT_RESOLUTION } from "./SUPPORT_RESOLUTION";
import { SupportHullProjection } from "./SupportHullProjection";
import { prepareSupportSearch } from "./prepareSupportSearch";
import { traceSupportRegion } from "./traceSupportRegion";

const ZERO: Vector = { x: 0, y: 0, z: 0 };
type Arms = ReturnType<typeof prepareSupportSearch>["bearings"];


/**
 * Trace the same round cones for a boundary and for a proof of balance.
 * Only the proof needs a copy of the contact forces before the next pivot.
 *
 * When all contacts are coplanar with a single normal and zero pull, and a
 * twist-free force lies inside every friction cone, the support region is the
 * 2D convex hull of the contacts projected along the force onto `y = middle.y`
 * (0 simplex pivots), with exact separating planes and single-contact witnesses.
 */
export function prepareSupportProjection<T extends ISupportOutline = never>(
  { contacts, tolerance }: ISupportRegionProps,
  outline?: (
    trace: ReturnType<typeof traceSupportRegion>,
    middle: Vector,
    push: Vector,
  ) => T,
) {
  const { middle, bearings, extent, limit, carry }: ReturnType<typeof prepareSupportSearch> = prepareSupportSearch(
    { contacts },
  );
  const coplanar: ICoplanarPlane | null = detectCoplanarPlane(
    contacts,
    bearings,
    extent,
  );

  return (
    force: Vector,
    twist: number = 0,
  ): ISupportRegion | T | IUnbalancedSupport => {
    const weight: number = force.y;
    if (coplanar !== null && twist === 0 && weight > 0) {
      const push: Vector = {
        x: force.x / weight,
        y: 1,
        z: force.z / weight,
      };
      const direct: ReturnType<typeof traceSupportRegion> | null =
        tryCoplanarHullTrace(
          coplanar,
          bearings,
          push,
          extent,
          tolerance / 2,
          outline === undefined,
        );
      if (direct !== null) {
        if (outline) return outline(direct, middle, push);
        return finishRegion(direct, middle, push, weight, bearings, limit, tolerance);
      }
    }
    const carried: ReturnType<typeof carry> = carry(
      force,
      twist,
      outline === undefined,
    );
    if (!carried.success) return carried;
    const { push, reach } = carried;

    // Half the tolerance is for the sides, the other half for the excess of the searches.
    const trace: ReturnType<typeof traceSupportRegion> = traceSupportRegion(
      reach,
      extent,
      tolerance / 2,
    );

    if (outline) return outline(trace, middle, push);
    return finishRegion(trace, middle, push, weight, bearings, limit, tolerance);
  };
}

/** Finish a full support region from a traced boundary and its proofs. */
function finishRegion(
  trace: ReturnType<typeof traceSupportRegion>,
  middle: Vector,
  push: Vector,
  weight: number,
  bearings: Arms,
  limit: ReturnType<typeof prepareSupportSearch>["limit"],
  tolerance: number,
): ISupportRegion {
  const { sides, corners, open } = trace;
  return {
    success: true,
    edges: sides.map(({ x, z, offset, proof }) => {
      const normal: Vector = { x, y: -(x * push.x + z * push.z), z };
      return {
        normal,
        offset: offset + V.dot(normal, middle),
        limit: limit(proof),
      };
    }),
    corners: corners.map(({ x, z, loads }) => ({
      point: { x: middle.x + x, y: middle.y, z: middle.z + z },
      forces: () =>
        bearings.map(({ normal, pull }, i) =>
          V.addScaled(
            {
              x: loads![3 * i]! * weight,
              y: loads![3 * i + 1]! * weight,
              z: loads![3 * i + 2]! * weight,
            },
            normal,
            -pull,
          ),
        ),
    })),
    open: open.map(({ x, z }) => ({ x, y: 0, z })),
    load: sides.reduce(
      (least, { proof }) =>
        proof.excess > 0
          ? Math.min(least, (tolerance / 2 / proof.excess) * weight)
          : least,
      Infinity,
    ),
  };
}

interface ICoplanarPlane {
  readonly normal: Vector;
  readonly minFriction: number;
  readonly level: boolean;
  hull?: ReturnType<typeof SupportHullProjection.project>;
}

/** Check once at preparation time whether all contacts share one plane, one normal, and zero pull. */
function detectCoplanarPlane(
  contacts: ISupportRegionProps["contacts"],
  bearings: Arms,
  extent: number,
): ICoplanarPlane | null {
  if (bearings.length < 3) return null;
  const first = bearings[0]!;
  if (contacts[0]!.pull !== 0) return null;
  let level = true;
  const n: Vector = {
    x: first.normal.x,
    y: first.normal.y,
    z: first.normal.z,
  };
  let minFriction: number = contacts[0]!.friction;
  const planeTol: number = SUPPORT_RESOLUTION * extent;
  for (let i: number = 0; i < bearings.length; ++i) {
    const b = bearings[i]!;
    if (contacts[i]!.pull !== 0) return null;
    // Signed zeros must also survive projection along either direction.
    if (b.arm.y !== 0 || Object.is(b.arm.x, -0) || Object.is(b.arm.z, -0)) level = false;
    if (1 - V.dot(b.normal, n) > SUPPORT_RESOLUTION) return null;
    if (Math.abs(V.dot(b.arm, n)) > planeTol) return null;
    const f: number = contacts[i]!.friction;
    if (f < minFriction) minFriction = f;
  }
  return { normal: n, minFriction, level };
}

/**
 * Compute the support region directly as the 2D convex hull of the projected
 * coplanar contacts whenever `push` lies inside every contact's friction cone.
 */
function tryCoplanarHullTrace(
  plane: ICoplanarPlane,
  bearings: Arms,
  push: Vector,
  extent: number,
  tolerance: number,
  witnesses: boolean,
): ReturnType<typeof traceSupportRegion> | null {
  const { normal: planeNormal, minFriction } = plane;
  const pushLenSq: number = push.x * push.x + 1 + push.z * push.z;
  const pushLen: number = Math.sqrt(pushLenSq);
  const nDotPush: number =
    planeNormal.x * push.x + planeNormal.y + planeNormal.z * push.z;
  if (nDotPush <= SUPPORT_RESOLUTION * pushLen) return null;
  if (minFriction < Infinity) {
    const tangSq: number = Math.max(0, pushLenSq - nDotPush * nDotPush);
    if (Math.sqrt(tangSq) > minFriction * nDotPush) return null;
  }

  // At zero height every projected coordinate, including the thinness
  // decisions and maximum over discarded points, is independent of the load.
  let hull = plane.hull;
  if (hull === undefined) {
    hull = SupportHullProjection.project(bearings, push, extent, tolerance);
    if (plane.level) plane.hull = hull;
  }
  if (hull === null) return null;
  const corners: IRegionReach[] = hull.map(({ index, x, z }) => {
    let loads: Float64Array | null = null;
    if (witnesses) {
      loads = new Float64Array(3 * bearings.length);
      loads[3 * index] = push.x;
      loads[3 * index + 1] = 1;
      loads[3 * index + 2] = push.z;
    }
    return {
      value: 0,
      open: false,
      x,
      z,
      held: 1,
      excess: 0,
      moment: ZERO,
      force: ZERO,
      loads,
    };
  });

  const sides: ReturnType<typeof traceSupportRegion>["sides"] = [];
  for (const { nx, nz, x, z, offset } of hull) {
    const eNormal: Vector = {
      x: nx,
      y: -(nx * push.x + nz * push.z),
      z: nz,
    };
    const proof: IRegionReach = {
      value: offset,
      open: false,
      x,
      z,
      held: 1,
      excess: 0,
      moment: V.cross(eNormal, planeNormal),
      force: V.scale(planeNormal, offset),
      loads: null,
    };
    sides.push({ x: nx, z: nz, offset, proof });
  }
  return { sides, corners, open: [] };
}
