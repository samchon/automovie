import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IClearanceGround } from "./IClearanceGround";
import { lowerSum } from "./lowerSum";
import { turnDirection } from "./turnDirection";
import { upperDiv } from "./upperDiv";
import { upperProduct } from "./upperProduct";
import { upperSum } from "./upperSum";

/**
 * Compute outward-rounded `[low, high]` signed plane distance (metres) of a link-local point
 * `(lx, ly, lz)` over a flat ground plane without first adding world origin and local offset.
 *
 * Evaluates the relative numerator `((Y - h) - sx * X - sz * Z) + (-sx, 1, -sz) · R(q) * local`
 * with directed rounding on every term and sign-aware division by the enclosed steepness
 * `[steepLo, steepHi]`. Writes the rotated local offset `(ox, oy, oz)` into `scratch[0..2]`
 * and `[low, high]` into `out[0..1]`.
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
): void {
  const X: number = places[at]!;
  const Y: number = places[at + 1]!;
  const Z: number = places[at + 2]!;
  const { height: h, slopeX: sx, slopeZ: sz } = ground;

  let ox: number = 0;
  let oy: number = 0;
  let oz: number = 0;
  let rotErr: number = 0;
  if (lx !== 0 || ly !== 0 || lz !== 0) {
    const qx: number = places[at + 3]!;
    const qy: number = places[at + 4]!;
    const qz: number = places[at + 5]!;
    const qw: number = places[at + 6]!;
    if (qx === 0 && qy === 0 && qz === 0 && (qw === 1 || qw === -1)) {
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

  // Relative vertical origin difference first so large common Y (e.g. 2^54) cancels before adding oy.
  const dyLo: number = lowerSum(Y, -h);
  const dyHi: number = upperSum(Y, -h);

  let baseLo: number = dyLo;
  let baseHi: number = dyHi;
  let locLo: number = lowerSum(oy, -rotErr);
  let locHi: number = upperSum(oy, rotErr);

  if (sx !== 0) {
    const absSx: number = Math.abs(sx);
    const sxXLo: number = signedProdLo(-sx, X);
    const sxXHi: number = signedProdHi(-sx, X);
    baseLo = lowerSum(baseLo, sxXLo);
    baseHi = upperSum(baseHi, sxXHi);
    const sxOxPad: number = upperProduct(absSx, rotErr);
    locLo = lowerSum(locLo, lowerSum(signedProdLo(-sx, ox), -sxOxPad));
    locHi = upperSum(locHi, upperSum(signedProdHi(-sx, ox), sxOxPad));
  }
  if (sz !== 0) {
    const absSz: number = Math.abs(sz);
    const szZLo: number = signedProdLo(-sz, Z);
    const szZHi: number = signedProdHi(-sz, Z);
    baseLo = lowerSum(baseLo, szZLo);
    baseHi = upperSum(baseHi, szZHi);
    const szOzPad: number = upperProduct(absSz, rotErr);
    locLo = lowerSum(locLo, lowerSum(signedProdLo(-sz, oz), -szOzPad));
    locHi = upperSum(locHi, upperSum(signedProdHi(-sz, oz), szOzPad));
  }

  const numLo: number = lowerSum(baseLo, locLo);
  const numHi: number = upperSum(baseHi, locHi);
  out[2] = rotErr;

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
