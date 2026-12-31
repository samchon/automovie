import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * Shift a fluid surface frame along its own `+Y` axis by a time-varying level curve
 * and add both the lever velocity `ω × (level · up)` and the vertical surface speed
 * `levelRate · up` so buoyancy depth and vertical damping stay exact on moving or
 * leaning carriers (`#8829`).
 */
export function shiftSurfaceLevel(
  level: IAutoMovieStagedCurve,
  second: number,
  frame: Float64Array,
  valueScratch: Float64Array,
  rateScratch: Float64Array,
  side: "left" | "right" = "right",
): void {
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(level, second, side, valueScratch, rateScratch);
  const h: number = valueScratch[0]!;
  const dh: number = rateScratch[0]!;
  const ux: number = frame[4]!;
  const uy: number = frame[7]!;
  const uz: number = frame[10]!;
  const dx: number = h * ux;
  const dy: number = h * uy;
  const dz: number = h * uz;
  const wx: number = frame[15]!;
  const wy: number = frame[16]!;
  const wz: number = frame[17]!;
  frame[0] = frame[0]! + dx;
  frame[1] = frame[1]! + dy;
  frame[2] = frame[2]! + dz;
  frame[12] = frame[12]! + dh * ux + (wy * dz - wz * dy);
  frame[13] = frame[13]! + dh * uy + (wz * dx - wx * dz);
  frame[14] = frame[14]! + dh * uz + (wx * dy - wy * dx);
}
