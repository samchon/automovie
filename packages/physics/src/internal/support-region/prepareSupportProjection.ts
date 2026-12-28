import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IRegionReach } from "./IRegionReach";
import type { ISupportOutline } from "./ISupportOutline";
import type { ISupportRegion } from "./ISupportRegion";
import type { ISupportRegionProps } from "./ISupportRegionProps";
import type { IUnbalancedSupport } from "./IUnbalancedSupport";
import { SUPPORT_RESOLUTION } from "./SUPPORT_RESOLUTION";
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
  hull?: readonly IEdge[] | null;
}

/** One corner and the outward normal and offset of the following edge. */
interface IEdge {
  readonly index: number;
  readonly x: number;
  readonly z: number;
  readonly nx: number;
  readonly nz: number;
  readonly offset: number;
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
    hull = projectHull(bearings, push, extent, tolerance);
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

function projectHull(
  bearings: Arms,
  push: Vector,
  extent: number,
  tolerance: number,
): readonly IEdge[] | null {
  // Project each contact arm along `push` onto y = 0.
  const n: number = bearings.length;
  const pts: { readonly index: number; readonly x: number; readonly z: number }[] =
    new Array(n);
  for (let i: number = 0; i < n; ++i) {
    const { arm } = bearings[i]!;
    pts[i] = {
      index: i,
      x: arm.x - arm.y * push.x,
      z: arm.z - arm.y * push.z,
    };
  }
  pts.sort((a, b) => (a.x !== b.x ? a.x - b.x : a.z - b.z));

  const near: number = Math.min(SUPPORT_RESOLUTION * extent, tolerance / 2);
  const unique: { readonly index: number; readonly x: number; readonly z: number }[] = [];
  for (let i: number = 0; i < n; ++i) {
    const p = pts[i]!;
    const prev = unique[unique.length - 1];
    if (
      prev !== undefined &&
      AutoMovieGeometryMath.hypot(p.x - prev.x, p.z - prev.z) <= near
    )
      continue;
    unique.push(p);
  }
  if (unique.length < 3) return null;

  const turn = (
    o: { readonly x: number; readonly z: number },
    a: { readonly x: number; readonly z: number },
    b: { readonly x: number; readonly z: number },
  ): number => (a.x - o.x) * (b.z - o.z) - (a.z - o.z) * (b.x - o.x);

  const lower: typeof unique = [];
  for (const p of unique) {
    while (
      lower.length >= 2 &&
      turn(lower[lower.length - 2]!, lower[lower.length - 1]!, p) <=
        SUPPORT_RESOLUTION * extent * extent
    )
      lower.pop();
    lower.push(p);
  }
  const upper: typeof unique = [];
  for (let i: number = unique.length - 1; i >= 0; --i) {
    const p = unique[i]!;
    while (
      upper.length >= 2 &&
      turn(upper[upper.length - 2]!, upper[upper.length - 1]!, p) <=
        SUPPORT_RESOLUTION * extent * extent
    )
      upper.pop();
    upper.push(p);
  }
  lower.pop();
  upper.pop();
  const hull = lower.concat(upper);
  if (hull.length < 3) return null;

  const edges: IEdge[] = [];
  for (let i: number = 0; i < hull.length; ++i) {
    const a = hull[i]!;
    const b = hull[(i + 1) % hull.length]!;
    const dx: number = b.x - a.x;
    const dz: number = b.z - a.z;
    const len: number = AutoMovieGeometryMath.hypot(dx, dz);
    if (len <= near) return null;
    const nx: number = dz / len;
    const nz: number = -dx / len;
    let offset: number = -Infinity;
    for (let j: number = 0; j < n; ++j) {
      const proj: number = nx * pts[j]!.x + nz * pts[j]!.z;
      if (proj > offset) offset = proj;
    }
    edges.push({ ...a, nx, nz, offset });
  }
  return edges;
}
