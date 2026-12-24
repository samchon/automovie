import {
  AutoMovieGeometryBinary64Operations as Binary64,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryOutwardIntervalOperations as Outward,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICenterOfMassEnclosure } from "./ICenterOfMassEnclosure";
import type { ISupportMarginEvaluation } from "./ISupportMarginEvaluation";

type Interval = Outward.IOutwardInterval;

const addI = Outward.addOutwardIntervals;
const mulI = Outward.multiplyOutwardIntervals;
const divI = Outward.divideOutwardIntervals;
const pt = Outward.pointOutwardInterval;
const enclose = Outward.encloseOutwardInterval;
const sumSign = Binary64.binary64SumProductsSign;
const hull2D = Math3.prepareConvexHull2D();

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Evaluate the certified signed support-hull margin against one declared
 * tolerance shared by both the solver and the admission gate.
 *
 * Uses `binary64SumProductsSign` for exact side/endpoint signs and outward
 * binary64 interval enclosures so moment-sum rounding noise is separated from
 * genuine support loss without length-scaled machine-epsilon heuristics.
 */
export function evaluateSupportMargin(
  point: ICenterOfMassEnclosure | IAutoMovieVector3,
  supportPoints: readonly IAutoMovieVector3[],
  tolerance: number = Film.FILM_REFINEMENT,
): ISupportMarginEvaluation {
  const hull: readonly IAutoMovieVector3[] = hull2D(supportPoints);
  if (hull.length === 0) {
    return {
      margin: -Infinity,
      enclosure: enclose(-Number.MAX_VALUE, -Number.MAX_VALUE),
      tolerance,
      status: "missingEvidence",
      hull,
      nearestPoint: ZERO,
      outwardNormal: ZERO,
    };
  }

  const nom: IAutoMovieVector3 = isEnclosure(point) ? point.center : point;
  const xInt: Interval = isEnclosure(point) ? point.x : pt(point.x);
  const zInt: Interval = isEnclosure(point) ? point.z : pt(point.z);
  const exactPoint: boolean = xInt[0] === xInt[1] && zInt[0] === zInt[1];

  const corners: readonly (readonly [number, number])[] = exactPoint
    ? [[nom.x, nom.z]]
    : [
        [xInt[0], zInt[0]],
        [xInt[0], zInt[1]],
        [xInt[1], zInt[0]],
        [xInt[1], zInt[1]],
      ];

  let nominalMargin: number;
  let nearestPoint: IAutoMovieVector3;
  let outwardNormal: IAutoMovieVector3;
  let encLo: number = Infinity;
  let encHi: number = -Infinity;

  if (hull.length === 1) {
    const a: IAutoMovieVector3 = hull[0]!;
    const dNom: number = Math.hypot(nom.x - a.x, nom.z - a.z);
    nominalMargin = dNom === 0 ? 0 : -dNom;
    nearestPoint = a;
    outwardNormal =
      dNom > 0 ? { x: (nom.x - a.x) / dNom, y: 0, z: (nom.z - a.z) / dNom } : ZERO;
    if (exactPoint) {
      const dEnc: Interval = pointDistanceEnclosure(nom.x, nom.z, a.x, a.z);
      const hi: number = Math.max(dEnc[1], dNom);
      const lo: number = Math.min(dEnc[0], dNom);
      encLo = hi === 0 ? 0 : -hi;
      encHi = lo === 0 ? 0 : -lo;
    } else {
      // Distance to point a is convex => max over box is at a corner;
      // min over box is 0 iff a lies inside [xInt, zInt].
      let maxD: number = 0;
      for (const [cx, cz] of corners) {
        const dEnc: Interval = pointDistanceEnclosure(cx, cz, a.x, a.z);
        if (dEnc[1] > maxD) maxD = dEnc[1];
      }
      const minD: number = pointToBoxDistanceLo(a.x, a.z, xInt, zInt);
      const hi: number = Math.max(maxD, dNom);
      const lo: number = Math.min(minD, dNom);
      encLo = hi === 0 ? 0 : -hi;
      encHi = lo === 0 ? 0 : -lo;
    }
  } else if (hull.length === 2) {
    const a: IAutoMovieVector3 = hull[0]!;
    const b: IAutoMovieVector3 = hull[1]!;
    const nomRes = pointToSegmentEnclosure(nom.x, nom.z, a, b);
    nominalMargin = nomRes.distance === 0 ? 0 : -nomRes.distance;
    nearestPoint = nomRes.nearest;
    outwardNormal = nomRes.outward;
    if (exactPoint) {
      encLo = nomRes.enclosure[1] === 0 ? 0 : -nomRes.enclosure[1];
      encHi = nomRes.enclosure[0] === 0 ? 0 : -nomRes.enclosure[0];
    } else {
      // Distance to segment ab is convex => max distance over box is at a corner.
      let maxD: number = nomRes.enclosure[1];
      let minD: number = nomRes.enclosure[0];
      let signPos: boolean = false;
      let signNeg: boolean = false;
      for (const [cx, cz] of corners) {
        const res = pointToSegmentEnclosure(cx, cz, a, b);
        if (res.enclosure[1] > maxD) maxD = res.enclosure[1];
        if (res.enclosure[0] < minD) minD = res.enclosure[0];
        const s: number = edgeCrossSign(a, b, cx, cz);
        if (s >= 0) signPos = true;
        if (s <= 0) signNeg = true;
      }
      const segMinX: number = Math.min(a.x, b.x);
      const segMaxX: number = Math.max(a.x, b.x);
      const segMinZ: number = Math.min(a.z, b.z);
      const segMaxZ: number = Math.max(a.z, b.z);
      const aabbOverlap: boolean =
        segMaxX >= xInt[0] &&
        segMinX <= xInt[1] &&
        segMaxZ >= zInt[0] &&
        segMinZ <= zInt[1];
      if (aabbOverlap && signPos && signNeg) {
        // Exact 2D SAT certifies box intersects segment ab.
        minD = 0;
      } else {
        // Disjoint box and segment: minimum distance is attained at either a
        // box corner to segment or a segment endpoint to the box.
        const dA: number = pointToBoxDistanceLo(a.x, a.z, xInt, zInt);
        const dB: number = pointToBoxDistanceLo(b.x, b.z, xInt, zInt);
        if (dA < minD) minD = dA;
        if (dB < minD) minD = dB;
      }
      encLo = maxD === 0 ? 0 : -maxD;
      encHi = minD === 0 ? 0 : -minD;
    }
  } else {
    const nomRes = pointToPolygonEnclosure(nom.x, nom.z, hull);
    nominalMargin = nomRes.margin;
    nearestPoint = nomRes.nearest;
    outwardNormal = nomRes.outward;
    if (exactPoint) {
      encLo = nomRes.enclosure[0];
      encHi = nomRes.enclosure[1];
    } else {
      // Signed margin is concave inside and -distance is concave outside =>
      // minimum signed margin over the box is always attained at a corner.
      encLo = nomRes.enclosure[0];
      let minCornerOutsideLo: number = Infinity;
      for (const [cx, cz] of corners) {
        const res = pointToPolygonEnclosure(cx, cz, hull);
        if (res.enclosure[0] < encLo) encLo = res.enclosure[0];
        if (res.enclosure[1] <= 0 && -res.enclosure[1] < minCornerOutsideLo)
          minCornerOutsideLo = -res.enclosure[1];
      }

      // Exact O(|H|) SAT between CoM box B and CCW convex polygon H.
      let hullMinX: number = Infinity;
      let hullMaxX: number = -Infinity;
      let hullMinZ: number = Infinity;
      let hullMaxZ: number = -Infinity;
      for (let i: number = 0; i < hull.length; ++i) {
        const v: IAutoMovieVector3 = hull[i]!;
        if (v.x < hullMinX) hullMinX = v.x;
        if (v.x > hullMaxX) hullMaxX = v.x;
        if (v.z < hullMinZ) hullMinZ = v.z;
        if (v.z > hullMaxZ) hullMaxZ = v.z;
      }
      let intersects: boolean =
        hullMaxX >= xInt[0] &&
        hullMinX <= xInt[1] &&
        hullMaxZ >= zInt[0] &&
        hullMinZ <= zInt[1];
      let minMaxInwardHi: number = Infinity;
      if (intersects) {
        for (let i: number = 0; i < hull.length; ++i) {
          const a: IAutoMovieVector3 = hull[i]!;
          const b: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
          // Exact binary64 comparison selects the box corner maximizing inward orientation.
          const cxMax: number = b.z >= a.z ? xInt[0] : xInt[1];
          const czMax: number = b.x >= a.x ? zInt[1] : zInt[0];
          if (edgeCrossSign(a, b, cxMax, czMax) < 0) {
            intersects = false;
            break;
          }
          const edgeHi: number = inwardEdgeDistanceHi(cxMax, czMax, a, b);
          if (edgeHi < minMaxInwardHi) minMaxInwardHi = edgeHi;
        }
      }

      if (intersects) {
        // B intersects H => sup_{p in B} signedMargin(p) >= 0 and <= min_e max_{c in B} inwardDist(c, e).
        encHi = Math.max(0, minMaxInwardHi);
      } else {
        // B and H are disjoint => min distance is attained at either a box corner
        // to H or a hull vertex to B.
        let minDistLo: number = minCornerOutsideLo;
        for (let i: number = 0; i < hull.length; ++i) {
          const v: IAutoMovieVector3 = hull[i]!;
          const dv: number = pointToBoxDistanceLo(v.x, v.z, xInt, zInt);
          if (dv < minDistLo) minDistLo = dv;
        }
        encHi = minDistLo === 0 ? 0 : -minDistLo;
      }
    }
  }

  const enclosure: Interval = enclose(
    Math.min(encLo, nominalMargin),
    Math.max(encHi, nominalMargin),
  );
  const threshold: number = -tolerance;
  const status: ISupportMarginEvaluation["status"] =
    enclosure[0] >= threshold
      ? "supported"
      : enclosure[1] < threshold
        ? "unsupported"
        : "undecided";

  return {
    margin: nominalMargin,
    enclosure,
    tolerance,
    status,
    hull,
    nearestPoint,
    outwardNormal,
  };
}

function subI(a: Interval, b: Interval): Interval {
  return addI(a, enclose(-b[1], -b[0]));
}

function sqrtOutward(sq: Interval): Interval {
  const loRaw: number = sq[0] <= 0 ? 0 : Math.sqrt(sq[0]);
  const hiRaw: number = sq[1] <= 0 ? 0 : Math.sqrt(sq[1]);
  // One-ULP outward step around binary64 sqrt (IEEE 754 correctly rounded <= 0.5 ulp).
  const lo: number =
    loRaw === 0 ? 0 : Math.max(0, loRaw * (1 - Number.EPSILON));
  const hi: number =
    hiRaw === 0 ? 0 : hiRaw * (1 + Number.EPSILON) + Number.MIN_VALUE;
  return enclose(lo, hi);
}

function pointDistanceEnclosure(
  px: number,
  pz: number,
  ax: number,
  az: number,
): Interval {
  const dx: Interval = subI(pt(px), pt(ax));
  const dz: Interval = subI(pt(pz), pt(az));
  const sq: Interval = addI(mulI(dx, dx), mulI(dz, dz));
  if (px === ax && pz === az) return pt(0);
  const raw: Interval = sqrtOutward(sq);
  return enclose(Math.max(raw[0], Number.MIN_VALUE), raw[1]);
}

function edgeCrossSign(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  px: number,
  pz: number,
): number {
  // Exact sign of (b.x - a.x)*(pz - a.z) - (b.z - a.z)*(px - a.x)
  // expanded into 6 un-subtracted binary64 products (no pre-rounding of b - a).
  return sumSign([
    [b.x, pz],
    [-a.x, pz],
    [-b.x, a.z],
    [-b.z, px],
    [a.z, px],
    [b.z, a.x],
  ])!;
}

function segmentDotASign(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  px: number,
  pz: number,
): number {
  // Exact sign of (b - a) · (p - a) expanded into 8 un-subtracted binary64 products.
  return sumSign([
    [b.x, px],
    [-a.x, px],
    [-b.x, a.x],
    [a.x, a.x],
    [b.z, pz],
    [-a.z, pz],
    [-b.z, a.z],
    [a.z, a.z],
  ])!;
}

function pointToBoxDistanceLo(
  vx: number,
  vz: number,
  xInt: Interval,
  zInt: Interval,
): number {
  const insideX: boolean = vx >= xInt[0] && vx <= xInt[1];
  const insideZ: boolean = vz >= zInt[0] && vz <= zInt[1];
  if (insideX && insideZ) return 0;
  const dxInt: Interval = insideX
    ? pt(0)
    : vx < xInt[0]
      ? subI(pt(xInt[0]), pt(vx))
      : subI(pt(vx), pt(xInt[1]));
  const dzInt: Interval = insideZ
    ? pt(0)
    : vz < zInt[0]
      ? subI(pt(zInt[0]), pt(vz))
      : subI(pt(vz), pt(zInt[1]));
  const dx: Interval = enclose(Math.max(0, dxInt[0]), Math.max(0, dxInt[1]));
  const dz: Interval = enclose(Math.max(0, dzInt[0]), Math.max(0, dzInt[1]));
  const raw: Interval = sqrtOutward(addI(mulI(dx, dx), mulI(dz, dz)));
  return Math.max(raw[0], Number.MIN_VALUE);
}

function inwardEdgeDistanceHi(
  cx: number,
  cz: number,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  const dxInt: Interval = subI(pt(b.x), pt(a.x));
  const dzInt: Interval = subI(pt(b.z), pt(a.z));
  const lenInt: Interval = sqrtOutward(
    addI(mulI(dxInt, dxInt), mulI(dzInt, dzInt)),
  );
  if (lenInt[0] <= 0) return Infinity;
  const crossInt: Interval = subI(
    mulI(dxInt, subI(pt(cz), pt(a.z))),
    mulI(dzInt, subI(pt(cx), pt(a.x))),
  );
  if (crossInt[1] <= 0) return 0;
  const hi: number = divI(
    enclose(Math.max(0, crossInt[0]), crossInt[1]),
    lenInt,
  )[1];
  return Math.max(0, hi);
}

/**
 * Exact distance enclosure from one binary64 XZ point `(px, pz)` to segment
 * `(ax, az) -> (bx, bz)`, certifying exact zero vs non-zero via
 * `binary64SumProductsSign`.
 */
function pointToSegmentEnclosure(
  px: number,
  pz: number,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): {
  readonly distance: number;
  readonly enclosure: Interval;
  readonly nearest: IAutoMovieVector3;
  readonly outward: IAutoMovieVector3;
} {
  const abx: number = b.x - a.x;
  const abz: number = b.z - a.z;
  const sA: number = segmentDotASign(a, b, px, pz);
  if (sA <= 0) {
    const d: number = Math.hypot(px - a.x, pz - a.z);
    const enc: Interval = pointDistanceEnclosure(px, pz, a.x, a.z);
    const outward: IAutoMovieVector3 =
      d > 0 ? { x: (px - a.x) / d, y: 0, z: (pz - a.z) / d } : ZERO;
    return {
      distance: d,
      enclosure: enclose(Math.min(enc[0], d), Math.max(enc[1], d)),
      nearest: a,
      outward,
    };
  }
  const sB: number = segmentDotASign(b, a, px, pz);
  if (sB <= 0) {
    const d: number = Math.hypot(px - b.x, pz - b.z);
    const enc: Interval = pointDistanceEnclosure(px, pz, b.x, b.z);
    const outward: IAutoMovieVector3 =
      d > 0 ? { x: (px - b.x) / d, y: 0, z: (pz - b.z) / d } : ZERO;
    return {
      distance: d,
      enclosure: enclose(Math.min(enc[0], d), Math.max(enc[1], d)),
      nearest: b,
      outward,
    };
  }

  // Projection lies strictly inside segment ab.
  const lenSq: number = abx * abx + abz * abz;
  const t: number = ((px - a.x) * abx + (pz - a.z) * abz) / lenSq;
  const nx: number = a.x + t * abx;
  const nz: number = a.z + t * abz;
  const nearest: IAutoMovieVector3 = { x: nx, y: a.y, z: nz };

  const sCross: number = edgeCrossSign(a, b, px, pz);
  if (sCross === 0) {
    return {
      distance: 0,
      enclosure: pt(0),
      nearest,
      outward: ZERO,
    };
  }

  const len: number = Math.hypot(abx, abz);
  const crossNom: number = abx * (pz - a.z) - abz * (px - a.x);
  const dNom: number = Math.abs(crossNom) / len;

  const dxInt: Interval = subI(pt(b.x), pt(a.x));
  const dzInt: Interval = subI(pt(b.z), pt(a.z));
  const lenInt: Interval = sqrtOutward(
    addI(mulI(dxInt, dxInt), mulI(dzInt, dzInt)),
  );
  const crossInt: Interval = subI(
    mulI(dxInt, subI(pt(pz), pt(a.z))),
    mulI(dzInt, subI(pt(px), pt(a.x))),
  );
  const absCrossLo: number =
    sCross > 0 ? Math.max(0, crossInt[0]) : Math.max(0, -crossInt[1]);
  const absCrossHi: number = Math.max(
    Math.abs(crossInt[0]),
    Math.abs(crossInt[1]),
  );
  const divEnc: Interval = divI(enclose(absCrossLo, absCrossHi), lenInt);
  // sCross !== 0 certifies strictly positive exact distance.
  const dLo: number = Math.max(Math.min(divEnc[0], dNom), Number.MIN_VALUE);
  const dHi: number = Math.max(divEnc[1], dNom);
  const sign: number = sCross > 0 ? 1 : -1;
  // Direction from segment toward point: (-abz, 0, abx) * sign / len.
  const outward: IAutoMovieVector3 = {
    x: (-abz * sign) / len,
    y: 0,
    z: (abx * sign) / len,
  };
  return {
    distance: dNom,
    enclosure: enclose(dLo, dHi),
    nearest,
    outward,
  };
}

/**
 * Evaluate exact signed distance from one binary64 XZ point to a CCW polygon
 * hull (`hull.length >= 3`), using `binary64SumProductsSign` to certify inside
 * vs outside without floating-point sign flips near zero.
 */
function pointToPolygonEnclosure(
  px: number,
  pz: number,
  hull: readonly IAutoMovieVector3[],
): {
  readonly margin: number;
  readonly enclosure: Interval;
  readonly nearest: IAutoMovieVector3;
  readonly outward: IAutoMovieVector3;
} {
  let allInside: boolean = true;
  let minInsideNom: number = Infinity;
  let minInsideLo: number = Infinity;
  let minInsideHi: number = Infinity;
  let insideNearest: IAutoMovieVector3 = hull[0]!;
  let insideOutward: IAutoMovieVector3 = ZERO;

  let minOutsideNom: number = Infinity;
  let minOutsideLo: number = Infinity;
  let minOutsideHi: number = Infinity;
  let outsideNearest: IAutoMovieVector3 = hull[0]!;
  let outsideOutward: IAutoMovieVector3 = ZERO;

  for (let i: number = 0; i < hull.length; ++i) {
    const a: IAutoMovieVector3 = hull[i]!;
    const b: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
    const abx: number = b.x - a.x;
    const abz: number = b.z - a.z;
    const sCross: number = edgeCrossSign(a, b, px, pz);
    if (sCross < 0) allInside = false;

    const seg = pointToSegmentEnclosure(px, pz, a, b);
    if (seg.distance < minOutsideNom) {
      minOutsideNom = seg.distance;
      minOutsideLo = seg.enclosure[0];
      minOutsideHi = seg.enclosure[1];
      outsideNearest = seg.nearest;
      const len: number = Math.hypot(abx, abz);
      outsideOutward =
        seg.distance > 0
          ? seg.outward
          : len > 0
            ? { x: abz / len, y: 0, z: -abx / len }
            : ZERO;
    }

    if (allInside) {
      const len: number = Math.hypot(abx, abz);
      const edgeNom: number =
        sCross === 0 ? 0 : (abx * (pz - a.z) - abz * (px - a.x)) / len;
      if (edgeNom < minInsideNom) {
        minInsideNom = edgeNom;
        if (sCross === 0) {
          minInsideLo = 0;
          minInsideHi = 0;
        } else {
          minInsideLo = Math.min(seg.enclosure[0], edgeNom);
          minInsideHi = Math.max(seg.enclosure[1], edgeNom);
        }
        insideNearest = seg.nearest;
        insideOutward = len > 0 ? { x: abz / len, y: 0, z: -abx / len } : ZERO;
      }
    }
  }

  if (allInside) {
    return {
      margin: minInsideNom,
      enclosure: enclose(minInsideLo, minInsideHi),
      nearest: insideNearest,
      outward: insideOutward,
    };
  }
  return {
    margin: -minOutsideNom,
    enclosure: enclose(-minOutsideHi, -minOutsideLo),
    nearest: outsideNearest,
    outward: outsideOutward,
  };
}

function isEnclosure(
  input: ICenterOfMassEnclosure | IAutoMovieVector3,
): input is ICenterOfMassEnclosure {
  return "center" in input;
}
