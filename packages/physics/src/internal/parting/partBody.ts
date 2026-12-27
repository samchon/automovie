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
    if (tolerance > 0 && Number.isFinite(tolerance)) share = tolerance;
    else
      report.tell(
        "range",
        tolerance,
        "a finite tolerance above 0",
        `The parting tolerance is ${tolerance}. ${SHARE} is taken instead.`,
        "Give a finite tolerance above 0.",
      );
  }
  const wholeValid: boolean = isValidWhole(whole);
  if (!wholeValid)
    report.tell(
      "range",
      whole.mass,
      "finite non-negative mass and finite motion and inertia on the whole body",
      "The whole body states non-finite or negative mass properties or non-finite velocity.",
      "Give finite non-negative mass and finite centre, inertia, and velocities for the whole body.",
    );
  let piecesValid: boolean = true;
  for (const [index, piece] of pieces.entries()) {
    if (isValidPiece(piece)) continue;
    piecesValid = false;
    report.tell(
      "range",
      index,
      "finite non-negative mass and finite centre, origin, and inertia on every piece",
      `Piece ${index} states non-finite or negative mass properties or a non-finite origin.`,
      "Give finite non-negative mass and finite centre, origin, and inertia for every piece.",
    );
  }
  const spin: IAutoMovieVector3 = V.scale(whole.angular, Math3.radians(1));
  function speedAt(place: IAutoMovieVector3): IAutoMovieVector3 {
    return V.add(whole.linear, V.cross(spin, V.subtract(place, whole.centre)));
  }
  const moved: readonly AutoMoviePhysicsBodyParting.IMoved[] = pieces.map(
    ({ mass, centre, inertia, origin }) => ({
      linear: speedAt(origin),
      angular: whole.angular,
      momentum: V.scale(speedAt(centre), mass),
      moment: turnBy(inertia, spin),
    }),
  );

  let [momentum, moment]: [IAutoMovieVector3, IAutoMovieVector3] = [
    V.scale(whole.linear, whole.mass),
    turnBy(whole.inertia, spin),
  ];
  let mass: number = whole.mass;
  /** Mass times place of all pieces about the centre of the whole, and their inertia there. */
  let first: IAutoMovieVector3 = V.create();
  const second: Float64Array = new Float64Array(6);
  for (const [index, piece] of pieces.entries()) {
    const arm: IAutoMovieVector3 = V.subtract(piece.centre, whole.centre);
    const { x, y, z } = arm;
    mass -= piece.mass;
    first = V.addScaled(first, arm, piece.mass);
    momentum = V.subtract(momentum, moved[index].momentum);
    moment =
      V.subtract(moment, V.add(moved[index].moment, V.cross(arm, moved[index].momentum)));
    for (
      const [k, far] of
      [y * y + z * z, z * z + x * x, x * x + y * y, -y * z, -z * x, -x * y].entries()
    )
      second[k] +=
      piece.inertia[k] + piece.mass * far;
  }

  if (wholeValid && piecesValid) {
    if (Math.abs(mass) > share * whole.mass)
      report.tell("missed", mass, "pieces that weigh as much as the whole", `The body weighs ${whole.mass} kilograms and its pieces ${whole.mass - mass}. The rest is lost at this second.`, "Give the pieces the mass of the body, or name the piece that is missing.");
    const greatest: number = Math.max(
      whole.inertia[0],
      whole.inertia[1],
      whole.inertia[2],
    );
    // The length at which the mass of the whole would have its inertia.
    const size: number = whole.mass > 0 ? Math.sqrt(greatest / whole.mass) : 0;
    const all: number = whole.mass - mass;
    const aside: number = all > 0 ? V.length(first) / all : 0;
    if (aside > share * size)
      report.tell("missed", aside, "pieces whose common centre is that of the whole", `The common centre of the pieces lies ${aside} metres beside that of the body, so the centre of all jumps at this second.`, "Give the pieces the places and masses that they have in the body.");
    const apart: number = Math.max(
      ...second.map((value, k) => Math.abs(value - whole.inertia[k])),
    );
    if (apart > share * greatest)
      report.tell("missed", apart, "pieces that have the inertia of the whole together", `Together the pieces have an inertia that differs by ${apart} kg m² from that of the body, so angular momentum is not kept at this second.`, "Give the pieces the inertia that they have in the body.");
  }
  return answerWith({ pieces: moved, mass, momentum, moment }, report.findings);
}

function isFiniteVec(v: IAutoMovieVector3): boolean {
  return Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
}

function classifySymmetricPsdFast(
  a: number,
  b: number,
  c: number,
  d: number,
  e: number,
  f: number,
  err: number,
): -1 | 0 | 1 {
  if (a < -err || b < -err || c < -err) return -1;
  if (a === 0 && (f !== 0 || e !== 0)) return -1;
  if (b === 0 && (f !== 0 || d !== 0)) return -1;
  if (c === 0 && (e !== 0 || d !== 0)) return -1;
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

function isExactInertiaPsdAndTriangle(
  xx: number,
  yy: number,
  zz: number,
  yz: number,
  zx: number,
  xy: number,
): boolean {
  const parts = [
    Math3.decomposeFiniteBinary64(xx),
    Math3.decomposeFiniteBinary64(yy),
    Math3.decomposeFiniteBinary64(zz),
    Math3.decomposeFiniteBinary64(yz),
    Math3.decomposeFiniteBinary64(zx),
    Math3.decomposeFiniteBinary64(xy),
  ] as const;
  let minExp: number = Infinity;
  for (const part of parts)
    if (part.significand !== 0n && part.exponent < minExp)
      minExp = part.exponent;
  if (!Number.isFinite(minExp)) return true;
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
  for (let k: number = 0; k < 6; ++k) {
    const entry: number = inertia[k]!;
    if (!Number.isFinite(entry)) return false;
  }
  const xx: number = inertia[0]!;
  const yy: number = inertia[1]!;
  const zz: number = inertia[2]!;
  const yz: number = inertia[3]!;
  const zx: number = inertia[4]!;
  const xy: number = inertia[5]!;
  if (xx < 0 || yy < 0 || zz < 0) return false;
  const scale: number = Math.max(xx, yy, zz);
  if (scale === 0) return yz === 0 && zx === 0 && xy === 0;
  // Divide directly by `scale` so subnormals (e.g. `Number.MIN_VALUE`) never
  // overflow an intermediate reciprocal `1 / scale`.
  const a: number = xx / scale;
  const b: number = yy / scale;
  const c: number = zz / scale;
  const d: number = yz / scale;
  const e: number = zx / scale;
  const f: number = xy / scale;
  if (Math.abs(d) > 1 || Math.abs(e) > 1 || Math.abs(f) > 1) return false;
  const err: number = 16 * Number.EPSILON;
  const psdFast: -1 | 0 | 1 = classifySymmetricPsdFast(a, b, c, d, e, f, err);
  if (psdFast < 0) return false;
  const halfTrace: number = 0.5 * (a + b + c);
  const triFast: -1 | 0 | 1 = classifySymmetricPsdFast(
    halfTrace - a,
    halfTrace - b,
    halfTrace - c,
    -d,
    -e,
    -f,
    err,
  );
  if (triFast < 0) return false;
  if (psdFast > 0 && triFast > 0) return true;
  // Ambiguous boundary or tiny minor: decide with exact binary64 dyadic arithmetic.
  return isExactInertiaPsdAndTriangle(xx, yy, zz, yz, zx, xy);
}

function isValidWhole(whole: AutoMoviePhysicsBodyParting.IWhole): boolean {
  return (
    Number.isFinite(whole.mass) &&
    whole.mass >= 0 &&
    isFiniteVec(whole.centre) &&
    isFiniteVec(whole.linear) &&
    isFiniteVec(whole.angular) &&
    isValidInertia(whole.inertia)
  );
}

function isValidPiece(piece: AutoMoviePhysicsBodyParting.IPiece): boolean {
  return (
    Number.isFinite(piece.mass) &&
    piece.mass >= 0 &&
    isFiniteVec(piece.centre) &&
    isFiniteVec(piece.origin) &&
    isValidInertia(piece.inertia)
  );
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
