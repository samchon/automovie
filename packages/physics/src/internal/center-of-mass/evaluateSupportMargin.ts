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
  const sA: number = sumSign([
    [abx, px],
    [-abx, a.x],
    [abz, pz],
    [-abz, a.z],
  ])!;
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
  const sB: number = sumSign([
    [abx, b.x],
    [-abx, px],
    [abz, b.z],
    [-abz, pz],
  ])!;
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

  const sCross: number = sumSign([
    [abx, pz],
    [-abx, a.z],
    [-abz, px],
    [abz, a.x],
  ])!;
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
  const lenInt: Interval = sqrtOutward(addI(mulI(dxInt, dxInt), mulI(dzInt, dzInt)));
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
  const dLo: number = Math.max(
    Math.min(divEnc[0], dNom),
    Number.MIN_VALUE,
  );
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
    const sCross: number = sumSign([
      [abx, pz],
      [-abx, a.z],
      [-abz, px],
      [abz, a.x],
    ])!;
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
      const containsA: boolean =
        a.x >= xInt[0] && a.x <= xInt[1] && a.z >= zInt[0] && a.z <= zInt[1];
      let minD: number = 0;
      if (!containsA) {
        const clX: number = Math.min(Math.max(a.x, xInt[0]), xInt[1]);
        const clZ: number = Math.min(Math.max(a.z, zInt[0]), zInt[1]);
        minD = pointDistanceEnclosure(clX, clZ, a.x, a.z)[0];
      }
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
      const abx: number = b.x - a.x;
      const abz: number = b.z - a.z;
      for (const [cx, cz] of corners) {
        const res = pointToSegmentEnclosure(cx, cz, a, b);
        if (res.enclosure[1] > maxD) maxD = res.enclosure[1];
        if (res.enclosure[0] < minD) minD = res.enclosure[0];
        const s: number = sumSign([
          [abx, cz],
          [-abx, a.z],
          [-abz, cx],
          [abz, a.x],
        ])!;
        if (s >= 0) signPos = true;
        if (s <= 0) signNeg = true;
      }
      // If box straddles the supporting line, distance may reach 0.
      if (signPos && signNeg) minD = 0;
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
      encHi = nomRes.enclosure[1];
      for (const [cx, cz] of corners) {
        const res = pointToPolygonEnclosure(cx, cz, hull);
        if (res.enclosure[0] < encLo) encLo = res.enclosure[0];
        if (res.enclosure[1] > encHi) encHi = res.enclosure[1];
      }
      // If box straddles the boundary, ensure enclosure includes 0.
      if (encLo < 0 && encHi < 0) {
        // Check whether any hull vertex lies inside the box.
        for (const v of hull) {
          if (
            v.x >= xInt[0] &&
            v.x <= xInt[1] &&
            v.z >= zInt[0] &&
            v.z <= zInt[1]
          ) {
            encHi = 0;
            break;
          }
        }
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
