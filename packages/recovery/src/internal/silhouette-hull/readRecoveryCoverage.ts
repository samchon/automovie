import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryHullView } from "../contracts";

import { recoveryProjectionRow } from "./recoveryProjectionRow";

/**
 * The coverage a view shows at a point, read between the centers of its pixels,
 * or null when the point lies behind the camera or outside the picture.
 */
export function readRecoveryCoverage(
  view: IAutoMovieRecoveryHullView,
  point: Readonly<AutoMovieVector3Tuple>,
): number | null {
  const { projection: p, width, height, coverage }: IAutoMovieRecoveryHullView =
    view;
  const w = recoveryProjectionRow(p, 8, point);
  if (w !== null && w <= 0) return null;
  const a = w === null ? null : recoveryProjectionRow(p, 0, point);
  if (a !== null && a < 0) return null;
  const b = a === null ? null : recoveryProjectionRow(p, 4, point);
  if (b !== null && b < 0) return null;
  let u: number, v: number;
  // With at most 32 epsilons per row, twice their combined bound
  // encloses division and the comparison with the far image edge.
  const margin = 128 * Number.EPSILON;
  u = w !== null && a !== null ? a / w : 0;
  v = w !== null && b !== null ? b / w : 0;
  if (u > width * (1 + margin) || v > height * (1 + margin)) return null;
  if (b === null || u >= width * (1 - margin) || v >= height * (1 - margin)) {
    // Opposite overflowing products can cancel while the depth is only
    // one subnormal unit. Sum each row in units of 2^-2148, the smallest
    // possible product of two nonzero binary64 values.
    const coordinates = [...point, 1].map(value => AutoMovieGeometryMath.decomposeFiniteBinary64(value));
    function rowAt(i: number): bigint {
      let sum: bigint = 0n;
      for (const [j, coordinate] of coordinates.entries()) {
        const coefficient = AutoMovieGeometryMath.decomposeFiniteBinary64(p[i + j]!);
        sum += (coefficient.significand * coordinate.significand) <<
          BigInt(coefficient.exponent + coordinate.exponent + 2148);
      }
      return sum;
    }
    const depth: bigint = rowAt(8);
    if (depth <= 0n) return null;
    const horizontal: bigint = rowAt(0);
    if (horizontal < 0n || horizontal > BigInt(width) * depth) return null;
    const vertical: bigint = rowAt(4);
    if (vertical < 0n || vertical > BigInt(height) * depth) return null;
    u = pixelRatio(horizontal, depth);
    v = pixelRatio(vertical, depth);
  }
  const visible: boolean = u >= 0 && u <= width && v >= 0 && v <= height;
  if (!visible) return null;
  const column: number = Math.min(Math.max(u - 0.5, 0), width - 1);
  const row: number = Math.min(Math.max(v - 0.5, 0), height - 1);
  const left: number = Math.floor(column);
  const top: number = Math.floor(row);
  const right: number = Math.min(left + 1, width - 1);
  const bottom: number = Math.min(top + 1, height - 1);
  const across: number = column - left;
  const down: number = row - top;
  return (
    (1 - down) *
      ((1 - across) * coverage[top * width + left]! +
        across * coverage[top * width + right]!) +
    down *
      ((1 - across) * coverage[bottom * width + left]! +
        across * coverage[bottom * width + right]!)
  );
}

/** Round an in-frame nonnegative quotient once, with ties to even. */
function pixelRatio(numerator: bigint, depth: bigint): number {
  if (numerator === 0n) return 0;
  if (numerator === depth) return 1;
  // Pixel dimensions are safe integers, so the shift is nonnegative.
  let shift: number = Math.max(0, Math.min(1074, 52 + depth.toString(2).length - numerator.toString(2).length));
  if (shift < 1074 && (numerator << BigInt(shift)) < (depth << 52n)) ++shift;
  const scaled: bigint = numerator << BigInt(shift);
  let rounded: bigint = scaled / depth;
  const twice: bigint = 2n * (scaled % depth);
  if (twice > depth || (twice === depth && (rounded & 1n) === 1n)) ++rounded;
  return Number(rounded) * AutoMovieGeometryMath.pow(2, -shift);
}
