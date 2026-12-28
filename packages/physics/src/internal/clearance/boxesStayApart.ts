import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";

import type { IClearancePair } from "./IClearancePair";
import type { IClearancePart } from "./IClearancePart";
import { turnDirection } from "./turnDirection";

type IBoxSolid = Extract<IAutoMovieRigSolid, { readonly kind: "box" }>;

/**
 * Intersect the times when translating boxes can overlap on each separating axis.
 *
 * A fixed direction in the carrier gives an affine signed gap between two box supports,
 * evaluated in closed form from the relative box centre and half-axes (`±d·D − Σ|d·U| − err`)
 * without projecting or reading the 8-corner hull arrays. Relative rotation between the
 * endpoints is rejected so a rotating sweep is never certified from endpoint boxes alone.
 *
 * @param need Metres to prove after allowing the slack.
 */
export function boxesStayApart(
  pair: IClearancePair,
  from: Float64Array,
  to: Float64Array,
  need: number,
  direction: Float64Array,
  scratch: Float64Array,
): boolean {
  const boxA: IBoxSolid | null = singleBox(pair.a);
  if (boxA === null) return false;
  const boxB: IBoxSolid | null = singleBox(pair.b);
  if (boxB === null) return false;
  if (
    pair.a.hull === null || !pair.a.hull.length ||
    pair.b.hull === null || !pair.b.hull.length
  )
    return false;
  const { x: hxA, y: hyA, z: hzA } = boxA.halfExtents;
  const { x: hxB, y: hyB, z: hzB } = boxB.halfExtents;
  if (!(hxA >= 0 && hyA >= 0 && hzA >= 0 && hxB >= 0 && hyB >= 0 && hzB >= 0))
    return false;

  const linkA: number = 7 * pair.a.link;
  const linkB: number = 7 * pair.b.link;
  const common: number = pair.common;
  // Never assume a rotating sweep equals its endpoint boxes: require constant attitude in the common carrier.
  if (
    !sameRelativeAttitude(from, to, linkA, common) ||
    !sameRelativeAttitude(from, to, linkB, common)
  )
    return false;

  const posA = boxA.transform.position;
  const posB = boxB.transform.position;
  const extA: number = Math.abs(posA.x) + Math.abs(posA.y) + Math.abs(posA.z) + 2 * (hxA + hyA + hzA);
  const extB: number = Math.abs(posB.x) + Math.abs(posB.y) + Math.abs(posB.z) + 2 * (hxB + hyB + hzB);
  const pErr: number = (pair.a.projectionError ?? 0) + (pair.b.projectionError ?? 0);
  const deltaFx: number = from[linkB]! - from[linkA]!;
  const deltaFy: number = from[linkB + 1]! - from[linkA + 1]!;
  const deltaFz: number = from[linkB + 2]! - from[linkA + 2]!;
  const deltaTx: number = to[linkB]! - to[linkA]!;
  const deltaTy: number = to[linkB + 1]! - to[linkA + 1]!;
  const deltaTz: number = to[linkB + 2]! - to[linkA + 2]!;
  const scaleFrom: number = Math.abs(deltaFx) + Math.abs(deltaFy) + Math.abs(deltaFz) + extA + extB;
  const scaleTo: number = Math.abs(deltaTx) + Math.abs(deltaTy) + Math.abs(deltaTz) + extA + extB;
  if (
    AutoMovieGeometryMath.overflowsBinary64(scaleFrom) ||
    AutoMovieGeometryMath.overflowsBinary64(scaleTo) ||
    AutoMovieGeometryMath.overflowsBinary64(pErr)
  )
    return false;
  const errFrom: number = 512 * (Number.EPSILON * scaleFrom + Number.MIN_VALUE) + pErr;
  const errTo: number = 512 * (Number.EPSILON * scaleTo + Number.MIN_VALUE) + pErr;

  // Relative box centre D = (tB - tA) + R_B p_B - R_A p_A at both endpoints.
  let dfx: number = deltaFx, dfy: number = deltaFy, dfz: number = deltaFz;
  let dtx: number = deltaTx, dty: number = deltaTy, dtz: number = deltaTz;
  if (posB.x !== 0 || posB.y !== 0 || posB.z !== 0) {
    turnDirection(from, linkB, 1, posB.x, posB.y, posB.z, scratch);
    dfx += scratch[0]!; dfy += scratch[1]!; dfz += scratch[2]!;
    turnDirection(to, linkB, 1, posB.x, posB.y, posB.z, scratch);
    dtx += scratch[0]!; dty += scratch[1]!; dtz += scratch[2]!;
  }
  if (posA.x !== 0 || posA.y !== 0 || posA.z !== 0) {
    turnDirection(from, linkA, 1, posA.x, posA.y, posA.z, scratch);
    dfx -= scratch[0]!; dfy -= scratch[1]!; dfz -= scratch[2]!;
    turnDirection(to, linkA, 1, posA.x, posA.y, posA.z, scratch);
    dtx -= scratch[0]!; dty -= scratch[1]!; dtz -= scratch[2]!;
  }

  // World unit axes and scaled half-axes at `from` (and `to` only when the common carrier turns).
  const pureSlide: boolean =
    samePoseAttitude(from, linkA, to, linkA) &&
    samePoseAttitude(from, linkB, to, linkB) &&
    (common < 0 || samePoseAttitude(from, 7 * common, to, 7 * common));
  const unitA = new Float64Array(9);
  const unitB = new Float64Array(9);
  const halfAF = new Float64Array(9);
  const halfBF = new Float64Array(9);
  const halfAT = pureSlide ? halfAF : new Float64Array(9);
  const halfBT = pureSlide ? halfBF : new Float64Array(9);
  writeBoxAxes(boxA, from, to, linkA, pureSlide, unitA, halfAF, halfAT, scratch);
  writeBoxAxes(boxB, from, to, linkB, pureSlide, unitB, halfBF, halfBT, scratch);

  const tested = new Float64Array(45);
  let testedCount: number = 0;
  let low: number = 0;
  let high: number = 1;

  for (let i: number = 0; i < 9; i += 3)
    if (clip(unitA[i]!, unitA[i + 1]!, unitA[i + 2]!)) return true;
  for (let i: number = 0; i < 9; i += 3)
    if (clip(unitB[i]!, unitB[i + 1]!, unitB[i + 2]!)) return true;
  for (let i: number = 0; i < 9; i += 3) {
    const ux: number = unitA[i]!, uy: number = unitA[i + 1]!, uz: number = unitA[i + 2]!;
    for (let j: number = 0; j < 9; j += 3) {
      const vx: number = unitB[j]!, vy: number = unitB[j + 1]!, vz: number = unitB[j + 2]!;
      if (clip(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx))
        return true;
    }
  }
  return false;

  function clip(x: number, y: number, z: number): boolean {
    const length: number = AutoMovieGeometryMath.hypot(x, y, z);
    if (!(length > 0)) return false;
    const dx: number = x / length;
    const dy: number = y / length;
    const dz: number = z / length;
    // Skip axes parallel to an already-tested line (e.g. shared face normals of aligned boxes).
    for (let k: number = 0; k < testedCount; ++k) {
      const at: number = 3 * k;
      const align: number = dx * tested[at]! + dy * tested[at + 1]! + dz * tested[at + 2]!;
      if (Math.abs(align) >= 1 - 1e-12) return false;
    }
    const slot: number = 3 * testedCount;
    tested[slot] = dx;
    tested[slot + 1] = dy;
    tested[slot + 2] = dz;
    ++testedCount;

    direction[0] = dx;
    direction[1] = dy;
    direction[2] = dz;
    const dotFrom: number = dx * dfx + dy * dfy + dz * dfz;
    const rSumFrom: number =
      halfSupport(halfAF, dx, dy, dz) + halfSupport(halfBF, dx, dy, dz);
    const rFrom: number = rSumFrom + errFrom;
    let dotTo: number;
    let rTo: number;
    if (pureSlide) {
      dotTo = dx * dtx + dy * dty + dz * dtz;
      rTo = rSumFrom + errTo;
    } else {
      let dxTo: number = dx, dyTo: number = dy, dzTo: number = dz;
      if (common >= 0) {
        turnDirection(from, 7 * common, -1, dx, dy, dz, scratch);
        turnDirection(to, 7 * common, 1, scratch[0]!, scratch[1]!, scratch[2]!, scratch);
        dxTo = scratch[0]!;
        dyTo = scratch[1]!;
        dzTo = scratch[2]!;
      }
      dotTo = dxTo * dtx + dyTo * dty + dzTo * dtz;
      rTo = halfSupport(halfAT, dxTo, dyTo, dzTo) + halfSupport(halfBT, dxTo, dyTo, dzTo) + errTo;
    }
    for (let sign: number = 1; sign >= -1; sign -= 2) {
      const start: number = sign * dotFrom - rFrom - need;
      const end: number = sign * dotTo - rTo - need;
      if (
        AutoMovieGeometryMath.overflowsBinary64(start) ||
        AutoMovieGeometryMath.overflowsBinary64(end)
      )
        continue;
      if (start >= 0 && end >= 0) return true;
      if (AutoMovieGeometryMath.overflowsBinary64(start - end)) continue;
      if (start === end) continue;
      // Expand the overlap for the rounded difference and ratio.
      if (start > 0)
        low = Math.max(low, start / (start - end) - 4 * Number.EPSILON);
      if (end > 0)
        high = Math.min(high, start / (start - end) + 4 * Number.EPSILON);
      if (low > high) return true;
    }
    return false;
  }
}

function singleBox({ solids }: IClearancePart): IBoxSolid | null {
  const own = solids[0];
  if (solids.length !== 1 || own?.type !== "convex" || own.solid.kind !== "box")
    return null;
  return own.solid;
}

function halfSupport(halfAxes: Float64Array, dx: number, dy: number, dz: number): number {
  return (
    Math.abs(dx * halfAxes[0]! + dy * halfAxes[1]! + dz * halfAxes[2]!) +
    Math.abs(dx * halfAxes[3]! + dy * halfAxes[4]! + dz * halfAxes[5]!) +
    Math.abs(dx * halfAxes[6]! + dy * halfAxes[7]! + dz * halfAxes[8]!)
  );
}

function writeBoxAxes(
  box: IBoxSolid,
  from: Float64Array,
  to: Float64Array,
  link: number,
  pureSlide: boolean,
  unitFrom: Float64Array,
  halfFrom: Float64Array,
  halfTo: Float64Array,
  scratch: Float64Array,
): void {
  const { rotation } = box.transform;
  const { x: hx, y: hy, z: hz } = box.halfExtents;
  const isIdentity: boolean = rotation.x === 0 && rotation.y === 0 && rotation.z === 0;
  const extents: readonly [number, number, number] = [hx, hy, hz];
  for (let axis: number = 0; axis < 3; ++axis) {
    let lx: number = axis === 0 ? 1 : 0;
    let ly: number = axis === 1 ? 1 : 0;
    let lz: number = axis === 2 ? 1 : 0;
    if (!isIdentity) {
      const r = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: lx, y: ly, z: lz });
      lx = r.x; ly = r.y; lz = r.z;
    }
    const h: number = extents[axis]!;
    const at: number = 3 * axis;
    turnDirection(from, link, 1, lx, ly, lz, scratch);
    unitFrom[at] = scratch[0]!;
    unitFrom[at + 1] = scratch[1]!;
    unitFrom[at + 2] = scratch[2]!;
    halfFrom[at] = h * scratch[0]!;
    halfFrom[at + 1] = h * scratch[1]!;
    halfFrom[at + 2] = h * scratch[2]!;
    if (!pureSlide) {
      turnDirection(to, link, 1, lx, ly, lz, scratch);
      halfTo[at] = h * scratch[0]!;
      halfTo[at + 1] = h * scratch[1]!;
      halfTo[at + 2] = h * scratch[2]!;
    }
  }
}

function samePoseAttitude(
  a: Float64Array,
  linkA: number,
  b: Float64Array,
  linkB: number,
): boolean {
  const ax: number = a[linkA + 3]!, ay: number = a[linkA + 4]!, az: number = a[linkA + 5]!, aw: number = a[linkA + 6]!;
  const bx: number = b[linkB + 3]!, by: number = b[linkB + 4]!, bz: number = b[linkB + 5]!, bw: number = b[linkB + 6]!;
  return (
    (ax === bx && ay === by && az === bz && aw === bw) ||
    (ax === -bx && ay === -by && az === -bz && aw === -bw)
  );
}

/** Verify that a link keeps constant orientation in the common carrier (or world if `common < 0`). */
function sameRelativeAttitude(
  from: Float64Array,
  to: Float64Array,
  link: number,
  common: number,
): boolean {
  let ax: number = from[link + 3]!, ay: number = from[link + 4]!, az: number = from[link + 5]!, aw: number = from[link + 6]!;
  let bx: number = to[link + 3]!, by: number = to[link + 4]!, bz: number = to[link + 5]!, bw: number = to[link + 6]!;
  if (common >= 0) {
    const c: number = 7 * common;
    const fx: number = -from[c + 3]!, fy: number = -from[c + 4]!, fz: number = -from[c + 5]!, fw: number = from[c + 6]!;
    const rax: number = fw * ax + fx * aw + fy * az - fz * ay;
    const ray: number = fw * ay - fx * az + fy * aw + fz * ax;
    const raz: number = fw * az + fx * ay - fy * ax + fz * aw;
    const raw: number = fw * aw - fx * ax - fy * ay - fz * az;
    ax = rax; ay = ray; az = raz; aw = raw;
    const tx: number = -to[c + 3]!, ty: number = -to[c + 4]!, tz: number = -to[c + 5]!, tw: number = to[c + 6]!;
    const rbx: number = tw * bx + tx * bw + ty * bz - tz * by;
    const rby: number = tw * by - tx * bz + ty * bw + tz * bx;
    const rbz: number = tw * bz + tx * by - ty * bx + tz * bw;
    const rbw: number = tw * bw - tx * bx - ty * by - tz * bz;
    bx = rbx; by = rby; bz = rbz; bw = rbw;
  }
  const normA: number = ax * ax + ay * ay + az * az + aw * aw;
  const normB: number = bx * bx + by * by + bz * bz + bw * bw;
  if (!(normA > 0) || !(normB > 0)) return false;
  const dot: number = Math.abs(ax * bx + ay * by + az * bz + aw * bw);
  // Maximum rotational arc bulge is <= (1 - cos(theta/2)) * R <= sin^2(theta/2) * R <= 64 * EPS * R,
  // strictly enclosed by the 512 * EPS * scale rounding bound.
  return dot * dot >= (1 - 64 * Number.EPSILON) * normA * normB;
}
