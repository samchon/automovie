import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IClearanceGround } from "./IClearanceGround";
import { lowerSum } from "./lowerSum";
import { turnDirection } from "./turnDirection";
import { upperDiv } from "./upperDiv";
import { upperProduct } from "./upperProduct";
import { upperSum } from "./upperSum";

/**
 * Compute outward-rounded `[low, high]` signed plane distance (metres) of a link-local point
 * `(lx, ly, lz) + (oxLocal, oyLocal, ozLocal)` over a flat ground plane without first adding
 * world origin, local centre, and local vertex offset.
 *
 * Evaluates `(((Y - h) - sx * X - sz * Z) + (-sx, 1, -sz) · R(q) * centre) + (-sx, 1, -sz) · R(q) * offset`
 * with directed rounding on every term and sign-aware division by the enclosed steepness
 * `[steepLo, steepHi]`. Writes rotated `centre` into `scratch[0..2]`, optional rotated `offset`
 * into `offScratch[0..2]`, and `[low, high, rotErr]` into `out[0..2]`.
 */
export function planeOffset(
  ground: Pick<IClearanceGround, "height" | "slopeX" | "slopeZ" | "steep">,
  places: Float64Array,
  at: number,
  lx: number,
  ly: number,
  lz: number,
  scratch: Float64Array,
  out: Float64Array,
  oxLocal: number = 0,
  oyLocal: number = 0,
  ozLocal: number = 0,
  offScratch?: Float64Array,
): void {
  const X: number = places[at]!;
  const Y: number = places[at + 1]!;
  const Z: number = places[at + 2]!;
  const { height: h, slopeX: sx, slopeZ: sz } = ground;
  const qx: number = places[at + 3]!;
  const qy: number = places[at + 4]!;
  const qz: number = places[at + 5]!;
  const qw: number = places[at + 6]!;
  const isIdentity: boolean = qx === 0 && qy === 0 && qz === 0 && (qw === 1 || qw === -1);

  let ox: number = 0;
  let oy: number = 0;
  let oz: number = 0;
  let rotErr: number = 0;
  if (lx !== 0 || ly !== 0 || lz !== 0) {
    if (isIdentity) {
      ox = lx;
      oy = ly;
      oz = lz;
      scratch[0] = ox;
      scratch[1] = oy;
      scratch[2] = oz;
    } else {
      turnDirection(places, at, 1, lx, ly, lz, scratch);
      ox = scratch[0]!;
      oy = scratch[1]!;
      oz = scratch[2]!;
      const localScale: number = Math.abs(lx) + Math.abs(ly) + Math.abs(lz);
      rotErr = upperSum(
        upperProduct(16 * Number.EPSILON, localScale),
        16 * Number.MIN_VALUE,
      );
    }
  } else {
    scratch[0] = 0;
    scratch[1] = 0;
    scratch[2] = 0;
  }

  let vx: number = 0;
  let vy: number = 0;
  let vz: number = 0;
  let offRotErr: number = 0;
  const hasOffset: boolean = oxLocal !== 0 || oyLocal !== 0 || ozLocal !== 0;
  if (hasOffset) {
    if (isIdentity) {
      vx = oxLocal;
      vy = oyLocal;
      vz = ozLocal;
      if (offScratch !== undefined) {
        offScratch[0] = vx;
        offScratch[1] = vy;
        offScratch[2] = vz;
      }
    } else {
      const target: Float64Array = offScratch ?? scratch;
      turnDirection(places, at, 1, oxLocal, oyLocal, ozLocal, target);
      vx = target[0]!;
      vy = target[1]!;
      vz = target[2]!;
      if (offScratch === undefined) {
        scratch[0] = ox;
        scratch[1] = oy;
        scratch[2] = oz;
      }
      const offScale: number = Math.abs(oxLocal) + Math.abs(oyLocal) + Math.abs(ozLocal);
      offRotErr = upperSum(
        upperProduct(16 * Number.EPSILON, offScale),
        16 * Number.MIN_VALUE,
      );
    }
  } else if (offScratch !== undefined) {
    offScratch[0] = 0;
    offScratch[1] = 0;
    offScratch[2] = 0;
  }

  // Relative vertical origin difference first, then solid centre, then local vertex offset so
  // large common Y (either world origin = 2^54 or solid centre = 2^54) cancels before adding offset.
  let baseLo: number = lowerSum(Y, -h);
  let baseHi: number = upperSum(Y, -h);
  let locLo: number = lowerSum(oy, -rotErr);
  let locHi: number = upperSum(oy, rotErr);

  if (sx !== 0) {
    const absSx: number = Math.abs(sx);
    baseLo = lowerSum(baseLo, signedProdLo(-sx, X));
    baseHi = upperSum(baseHi, signedProdHi(-sx, X));
    const sxOxPad: number = upperProduct(absSx, rotErr);
    locLo = lowerSum(locLo, lowerSum(signedProdLo(-sx, ox), -sxOxPad));
    locHi = upperSum(locHi, upperSum(signedProdHi(-sx, ox), sxOxPad));
  }
  if (sz !== 0) {
    const absSz: number = Math.abs(sz);
    baseLo = lowerSum(baseLo, signedProdLo(-sz, Z));
    baseHi = upperSum(baseHi, signedProdHi(-sz, Z));
    const szOzPad: number = upperProduct(absSz, rotErr);
    locLo = lowerSum(locLo, lowerSum(signedProdLo(-sz, oz), -szOzPad));
    locHi = upperSum(locHi, upperSum(signedProdHi(-sz, oz), szOzPad));
  }

  let numLo: number = lowerSum(baseLo, locLo);
  let numHi: number = upperSum(baseHi, locHi);

  if (hasOffset) {
    let offLo: number = lowerSum(vy, -offRotErr);
    let offHi: number = upperSum(vy, offRotErr);
    if (sx !== 0) {
      const sxVxPad: number = upperProduct(Math.abs(sx), offRotErr);
      offLo = lowerSum(offLo, lowerSum(signedProdLo(-sx, vx), -sxVxPad));
      offHi = upperSum(offHi, upperSum(signedProdHi(-sx, vx), sxVxPad));
    }
    if (sz !== 0) {
      const szVzPad: number = upperProduct(Math.abs(sz), offRotErr);
      offLo = lowerSum(offLo, lowerSum(signedProdLo(-sz, vz), -szVzPad));
      offHi = upperSum(offHi, upperSum(signedProdHi(-sz, vz), szVzPad));
    }
    numLo = lowerSum(numLo, offLo);
    numHi = upperSum(numHi, offHi);
  }

  out[2] = upperSum(rotErr, offRotErr);

  if (sx === 0 && sz === 0) {
    out[0] = numLo;
    out[1] = numHi;
    return;
  }

  const rawSteep: number = AutoMovieGeometryMath.hypot(sx, 1, sz);
  const steepErr: number = 4 * (Number.EPSILON * rawSteep + Number.MIN_VALUE);
  const steepLo: number = Math.max(1, lowerSum(rawSteep, -steepErr));
  const steepHi: number = upperSum(rawSteep, steepErr);

  out[0] = numLo >= 0 ? lowerDivPos(numLo, steepHi) : -upperDiv(-numLo, steepLo);
  out[1] = numHi >= 0 ? upperDiv(numHi, steepLo) : -lowerDivPos(-numHi, steepHi);
}

function lowerProdPos(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  if (a === Infinity || b === Infinity) return Infinity;
  const raw: number = a * b;
  if (raw === 0) return 0;
  return raw === Infinity
    ? Number.MAX_VALUE
    : AutoMovieGeometryMath.adjacentFloat64(raw, false);
}

function lowerDivPos(a: number, b: number): number {
  if (a === 0 || b === Infinity) return 0;
  if (a === Infinity || b === 0) return Infinity;
  const raw: number = a / b;
  if (raw === 0) return 0;
  return raw === Infinity
    ? Number.MAX_VALUE
    : AutoMovieGeometryMath.adjacentFloat64(raw, false);
}

function signedProdLo(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return (a > 0) === (b > 0)
    ? lowerProdPos(Math.abs(a), Math.abs(b))
    : -upperProduct(Math.abs(a), Math.abs(b));
}

function signedProdHi(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return (a > 0) === (b > 0)
    ? upperProduct(Math.abs(a), Math.abs(b))
    : -lowerProdPos(Math.abs(a), Math.abs(b));
}
