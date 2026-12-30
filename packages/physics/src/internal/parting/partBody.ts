import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsBodyParting } from "../../services/AutoMoviePhysicsBodyParting";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";

/** Default relative tolerance when the caller omits `tolerance`. */
const SHARE: number = 1 / 1000;

/**
 * Give the pieces of a body its movement, and compare them with it.
 *
 * Each piece receives `v + ω × (origin − centre)` and angular velocity `ω`,
 * preserving total linear and angular momentum when piece masses, centres, and
 * shifted inertias match the whole by the parallel-axis theorem.
 *
 * @reference Goldstein, Poole and Safko, Classical Mechanics, 3rd ed.,
 *   Addison-Wesley, 2002, Ch. 5: rigid-body velocity field, momentum
 *   conservation, and the parallel-axis theorem.
 */
export function partBody(
  { whole, pieces, tolerance }: AutoMoviePhysicsBodyParting.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsBodyParting.IParted, AutoMoviePhysicsBodyParting.IParted> {
  const report: IFindingReport = createFindingReport(
    "AutoMoviePhysicsBodyParting.part",
  );
  let share: number = SHARE;
  if (tolerance !== undefined) {
    if (tolerance > 0) share = tolerance;
    else
      report.tell(
        "range",
        tolerance,
        "a tolerance above 0",
        `The parting tolerance is ${tolerance}. ${SHARE} is taken instead.`,
        "Give a tolerance above 0.",
      );
  }
  const wholeMassValid: boolean = whole.mass >= 0;
  const wholeInertiaValid: boolean = wholeMassValid && isValidInertia(whole.inertia);
  const wholeValid: boolean = wholeMassValid && wholeInertiaValid;
  if (!wholeValid)
    report.tell(
      "range",
      whole.mass,
      "a mass of 0 or more and an inertia that a body can have",
      "The whole body states a mass below 0 or an inertia that no body has.",
      "Give the whole body a mass of 0 or more and its inertia about its centre.",
    );
  let piecesMassValid: boolean = true;
  let piecesInertiaValid: boolean = true;
  const spin: IAutoMovieVector3 = V.scale(whole.angular, Math3.radians(1));
  const moved: AutoMoviePhysicsBodyParting.IMoved[] = new Array(pieces.length);
  let [momentum, moment]: [IAutoMovieVector3, IAutoMovieVector3] = [
    V.scale(whole.linear, whole.mass),
    turnBy(whole.inertia, spin),
  ];
  let mass: number = whole.mass;
  /** Mass times place of all pieces about the centre of the whole, and their inertia there. */
  let first: IAutoMovieVector3 = V.create();
  let xx: number = 0;
  let yy: number = 0;
  let zz: number = 0;
  let yz: number = 0;
  let zx: number = 0;
  let xy: number = 0;
  for (let index: number = 0; index < pieces.length; ++index) {
    const piece = pieces[index]!;
    const massOk: boolean = piece.mass >= 0;
    const inertiaOk: boolean = massOk && isValidInertia(piece.inertia);
    if (!massOk) piecesMassValid = false;
    if (!inertiaOk) piecesInertiaValid = false;
    if (!inertiaOk) report.tell(
      "range",
      index,
      "a mass of 0 or more and an inertia that a body can have, on every piece",
      `Piece ${index} states a mass below 0 or an inertia that no body has.`,
      "Give every piece a mass of 0 or more and its inertia about its centre.",
    );
    const arm: IAutoMovieVector3 = V.subtract(piece.centre, whole.centre);
    const { x, y, z } = arm;
    const speed = V.add(whole.linear, V.cross(spin, arm));
    const linear = piece.origin === piece.centre
      ? speed
      : V.add(whole.linear, V.cross(spin, V.subtract(piece.origin, whole.centre)));
    const item = {
      linear,
      angular: whole.angular,
      momentum: V.scale(speed, piece.mass),
      moment: turnBy(piece.inertia, spin),
    };
    moved[index] = item;
    mass -= piece.mass;
    first = V.addScaled(first, arm, piece.mass);
    momentum = V.subtract(momentum, item.momentum);
    moment = V.subtract(moment, V.add(item.moment, V.cross(arm, item.momentum)));
    if (!wholeValid || !piecesInertiaValid) continue;
    xx += piece.inertia[0]! + piece.mass * (y * y + z * z);
    yy += piece.inertia[1]! + piece.mass * (z * z + x * x);
    zz += piece.inertia[2]! + piece.mass * (x * x + y * y);
    yz += piece.inertia[3]! + piece.mass * (-y * z);
    zx += piece.inertia[4]! + piece.mass * (-z * x);
    xy += piece.inertia[5]! + piece.mass * (-x * y);
  }

  if (wholeMassValid && piecesMassValid) {
    // Check independently valid masses even when inertia fails so a missing piece still produces its own finding.
    // The sums over the pieces can overflow, and what then compares as nothing keeps no limit.
    const isWhole: boolean = Math.abs(mass) <= share * whole.mass;
    if (!isWhole)
      report.tell("missed", mass, "pieces that weigh as much as the whole", `The body weighs ${whole.mass} kilograms and its pieces ${whole.mass - mass}. The rest is lost at this second.`, "Give the pieces the mass of the body, or name the piece that is missing.");
  }
  if (wholeValid && piecesMassValid && piecesInertiaValid) {
    const greatest: number = Math.max(
      whole.inertia[0],
      whole.inertia[1],
      whole.inertia[2],
    );
    // The length at which the mass of the whole would have its inertia.
    const size: number = whole.mass > 0 ? Math.sqrt(greatest / whole.mass) : 0;
    const all: number = whole.mass - mass;
    const aside: number = all > 0 ? V.length(first) / all : 0;
    const isCentred: boolean = aside <= share * size;
    if (!isCentred)
      report.tell("missed", aside, "pieces whose common centre is that of the whole", `The common centre of the pieces lies ${aside} metres beside that of the body, so the centre of all jumps at this second.`, "Give the pieces the places and masses that they have in the body.");
    const apart: number = Math.max(
      Math.abs(xx - whole.inertia[0]!),
      Math.abs(yy - whole.inertia[1]!),
      Math.abs(zz - whole.inertia[2]!),
      Math.abs(yz - whole.inertia[3]!),
      Math.abs(zx - whole.inertia[4]!),
      Math.abs(xy - whole.inertia[5]!),
    );
    const isInert: boolean = apart <= share * greatest;
    if (!isInert)
      report.tell("missed", apart, "pieces that have the inertia of the whole together", `Together the pieces have an inertia that differs by ${apart} kg m² from that of the body, so angular momentum is not kept at this second.`, "Give the pieces the inertia that they have in the body.");
  }
  return answerWith({ pieces: moved, mass, momentum, moment }, report.findings);
}

/**
 * Exact real-arithmetic check of `u + v >= m` for `0 <= u <= v <= m` using Dekker/Knuth FastTwoSum
 * without BigInt allocation.
 */
function exactSumAtLeast(u: number, v: number, m: number): boolean {
  const sum: number = u + v;
  if (sum > m) return true;
  if (sum < m) return false;
  // FastTwoSum (`v >= u >= 0`): `sum + err = u + v` exactly.
  const err: number = u - (sum - v);
  return err >= 0;
}

/**
 * Exact check for a 2x2 symmetric block `[[p, r], [r, q]]` when the third axis has zero off-diagonals.
 * Returns `1` (certified PSD), `-1` (certified non-PSD), or `0` (ambiguous near zero minor).
 */
function classify2x2BlockPsd(p: number, q: number, r: number, err: number): -1 | 0 | 1 {
  if (p < -err || q < -err) return -1;
  if (r === 0) return p >= 0 && q >= 0 ? 1 : -1;
  if (p <= 0 || q <= 0) return -1;
  const minor: number = p * q - r * r;
  if (minor < -err) return -1;
  if (minor > err) return 1;
  return 0;
}

function classifySymmetricPsdFast(
  a: number,
  b: number,
  c: number,
  d: number,
  e: number,
  f: number,
  err: number,
  exact: boolean,
): -1 | 0 | 1 {
  if (a < -err || b < -err || c < -err) return -1;
  if (exact) {
    if (a === 0 && (f !== 0 || e !== 0)) return -1;
    if (b === 0 && (f !== 0 || d !== 0)) return -1;
    if (c === 0 && (e !== 0 || d !== 0)) return -1;
  }
  // Zero-coupled axis reduces 3x3 PSD to an exact 2x2 block (handles rods and axis-aligned plates without BigInt).
  if (e === 0 && f === 0) return a < -err ? -1 : a > err || (exact && a >= 0) ? classify2x2BlockPsd(b, c, d, err) : 0;
  if (d === 0 && f === 0) return b < -err ? -1 : b > err || (exact && b >= 0) ? classify2x2BlockPsd(a, c, e, err) : 0;
  if (d === 0 && e === 0) return c < -err ? -1 : c > err || (exact && c >= 0) ? classify2x2BlockPsd(a, b, f, err) : 0;
  const mXy: number = a * b - f * f;
  const mYz: number = b * c - d * d;
  const mZx: number = c * a - e * e;
  if (mXy < -err || mYz < -err || mZx < -err) return -1;
  const det: number =
    a * mYz - f * (f * c - d * e) + e * (f * d - b * e);
  if (det < -err) return -1;
  if (
    a > err &&
    b > err &&
    c > err &&
    mXy > err &&
    mYz > err &&
    mZx > err &&
    det > err
  )
    return 1;
  return 0;
}

function isExactBigIntPsd(
  a: bigint,
  b: bigint,
  c: bigint,
  d: bigint,
  e: bigint,
  f: bigint,
): boolean {
  if (a < 0n || b < 0n || c < 0n) return false;
  const mXy: bigint = a * b - f * f;
  const mYz: bigint = b * c - d * d;
  const mZx: bigint = c * a - e * e;
  if (mXy < 0n || mYz < 0n || mZx < 0n) return false;
  const det: bigint =
    a * mYz - f * (f * c - d * e) + e * (f * d - b * e);
  return det >= 0n;
}

function isExactInertiaPsdAndTriangle(inertia: Float64Array): boolean {
  const parts = [
    Math3.decomposeFiniteBinary64(inertia[0]!),
    Math3.decomposeFiniteBinary64(inertia[1]!),
    Math3.decomposeFiniteBinary64(inertia[2]!),
    Math3.decomposeFiniteBinary64(inertia[3]!),
    Math3.decomposeFiniteBinary64(inertia[4]!),
    Math3.decomposeFiniteBinary64(inertia[5]!),
  ] as const;
  let minExp: number = Infinity;
  for (const part of parts)
    if (part.significand !== 0n && part.exponent < minExp)
      minExp = part.exponent;
  if (minExp === Infinity) return true;
  const toInt = (
    part: { readonly significand: bigint; readonly exponent: number },
  ): bigint =>
    part.significand === 0n
      ? 0n
      : part.significand << BigInt(part.exponent - minExp);
  const A: bigint = toInt(parts[0]);
  const B: bigint = toInt(parts[1]);
  const C: bigint = toInt(parts[2]);
  const D: bigint = toInt(parts[3]);
  const E: bigint = toInt(parts[4]);
  const F: bigint = toInt(parts[5]);
  if (!isExactBigIntPsd(A, B, C, D, E, F)) return false;
  // Rigid-body triangle inequality `I_a + I_b >= I_c` <=> `((A+B+C) E - 2 I)` PSD.
  return isExactBigIntPsd(
    B + C - A,
    C + A - B,
    A + B - C,
    -2n * D,
    -2n * E,
    -2n * F,
  );
}

function isValidInertia(inertia: Float64Array): boolean {
  if (inertia.length < 6) return false;
  const xx: number = inertia[0]!;
  const yy: number = inertia[1]!;
  const zz: number = inertia[2]!;
  const yz: number = inertia[3]!;
  const zx: number = inertia[4]!;
  const xy: number = inertia[5]!;
  if (xx < 0 || yy < 0 || zz < 0) return false;
  // An overflowing tensor cannot be normalized or decomposed into dyadic factors.
  if (Math3.overflowsBinary64(Math.max(xx, yy, zz, Math.abs(yz), Math.abs(zx), Math.abs(xy))))
    return false;
  const scale: number = Math.max(xx, yy, zz);
  if (scale === 0) return yz === 0 && zx === 0 && xy === 0;
  // Diagonal inertia (rods, plates, boxes): PSD is exact and triangle inequality is exact via FastTwoSum.
  if (yz === 0 && zx === 0 && xy === 0) {
    if (xx >= yy && xx >= zz) return exactSumAtLeast(Math.min(yy, zz), Math.max(yy, zz), xx);
    if (yy >= xx && yy >= zz) return exactSumAtLeast(Math.min(xx, zz), Math.max(xx, zz), yy);
    return exactSumAtLeast(Math.min(xx, yy), Math.max(xx, yy), zz);
  }
  // Divide directly by `scale` so subnormals (e.g. `Number.MIN_VALUE`) never
  // overflow an intermediate reciprocal `1 / scale`.
  const a: number = xx / scale;
  const b: number = yy / scale;
  const c: number = zz / scale;
  const d: number = yz / scale;
  const e: number = zx / scale;
  const f: number = xy / scale;
  if (Math.abs(d) > 1 || Math.abs(e) > 1 || Math.abs(f) > 1) return false;
  // If any nonzero entry underflows to zero upon scaling, defer to exact dyadic arithmetic.
  if (
    (xx !== 0 && a === 0) || (yy !== 0 && b === 0) || (zz !== 0 && c === 0) ||
    (yz !== 0 && d === 0) || (zx !== 0 && e === 0) || (xy !== 0 && f === 0)
  )
    return isExactInertiaPsdAndTriangle(inertia);
  const err: number = 16 * Number.EPSILON;
  const psdFast: -1 | 0 | 1 = classifySymmetricPsdFast(a, b, c, d, e, f, err, true);
  if (psdFast < 0) return false;
  const halfTrace: number = 0.5 * (a + b + c);
  // Single-plane plate (`I_a + I_b >= I_c` exact via FastTwoSum when the third axis has true zero off-diagonals).
  if (psdFast > 0) {
    if (yz === 0 && zx === 0 && exactSumAtLeast(Math.min(xx, yy), Math.max(xx, yy), zz) && classify2x2BlockPsd(halfTrace - a, halfTrace - b, -f, err) > 0)
      return true;
    if (yz === 0 && xy === 0 && exactSumAtLeast(Math.min(xx, zz), Math.max(xx, zz), yy) && classify2x2BlockPsd(halfTrace - a, halfTrace - c, -e, err) > 0)
      return true;
    if (zx === 0 && xy === 0 && exactSumAtLeast(Math.min(yy, zz), Math.max(yy, zz), xx) && classify2x2BlockPsd(halfTrace - b, halfTrace - c, -d, err) > 0)
      return true;
  }
  const triFast: -1 | 0 | 1 = classifySymmetricPsdFast(
    halfTrace - a,
    halfTrace - b,
    halfTrace - c,
    -d,
    -e,
    -f,
    err,
    false,
  );
  if (triFast < 0) return false;
  if (psdFast > 0 && triFast > 0) return true;
  // Ambiguous boundary or tiny minor: decide with exact binary64 dyadic arithmetic.
  return isExactInertiaPsdAndTriangle(inertia);
}

/** Multiply an inertia by a turning speed in radians per second. */
function turnBy(
  [xx, yy, zz, yz, zx, xy]: Float64Array,
  { x, y, z }: IAutoMovieVector3,
): IAutoMovieVector3 {
  return V.create(
    xx * x + xy * y + zx * z,
    xy * x + yy * y + yz * z,
    zx * x + yz * y + zz * z,
  );
}
