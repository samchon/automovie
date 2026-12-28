import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieColor,
  IAutoMovieLightPattern,
} from "@automovie/interface";
import * as THREE from "three";

import { LIGHT_PATTERN_EDGE } from "./LIGHT_PATTERN_EDGE";

const DEFAULT_AZIMUTH: readonly number[] = [0];
const EMPTY_ROW: readonly number[] = [];
const HALF_PI: number = Math.PI / 2;
const RAD_TO_DEG: number = 180 / Math.PI;
const DEG_TO_RAD: number = Math.PI / 180;

interface IPatternGrid {
  readonly radius: Float64Array;
  readonly cosTurn: Float64Array;
  readonly sinTurn: Float64Array;
  readonly aroundDeg: Float64Array;
}

let cachedGrid: IPatternGrid | undefined;

function readPatternGrid(): IPatternGrid {
  if (cachedGrid !== undefined) return cachedGrid;
  const edge: number = LIGHT_PATTERN_EDGE;
  const count: number = edge * edge;
  const radius: Float64Array = new Float64Array(count);
  const cosTurn: Float64Array = new Float64Array(count);
  const sinTurn: Float64Array = new Float64Array(count);
  const aroundDeg: Float64Array = new Float64Array(count);
  let pixel: number = 0;
  for (let row: number = 0; row < edge; ++row) {
    const y: number = (2 * row + 1) / edge - 1;
    for (let column: number = 0; column < edge; ++column) {
      const x: number = (2 * column + 1) / edge - 1;
      radius[pixel] = AutoMovieGeometryMath.hypot(x, y);
      const turn: number = AutoMovieGeometryMath.atan2(y, x);
      cosTurn[pixel] = AutoMovieGeometryMath.cos(turn);
      sinTurn[pixel] = AutoMovieGeometryMath.sin(turn);
      aroundDeg[pixel] = (turn * RAD_TO_DEG + 360) % 360;
      ++pixel;
    }
  }
  cachedGrid = { radius, cosTurn, sinTurn, aroundDeg };
  return cachedGrid;
}

/**
 * Write a light's pattern into its map: the distribution times the picture in the
 * direction of each texel, as `writeLightPattern` reads it.
 *
 * Uses zero per-pixel allocations, O(log P) / O(log A) binary index lookups,
 * cross-host deterministic `AutoMovieGeometryMath` trig/hypot, and a single
 * half-float conversion per monochrome texel while preserving signed zero.
 *
 * @param reach Half-angle that the light reaches, radians.
 */
export function fillLightPattern(
  texels: Uint16Array,
  { distribution, picture }: IAutoMovieLightPattern,
  reach: number,
): void {
  const edge: number = LIGHT_PATTERN_EDGE;
  const oneHalf: number = THREE.DataUtils.toHalfFloat(1);

  const hasDist: boolean = distribution !== undefined;
  const polarAngles: readonly number[] = hasDist
    ? distribution!.polar
    : EMPTY_ROW;
  const polarLen: number = polarAngles.length;
  // Empty `polar` matches `degrees > undefined` (false) and falls through to `row[0] ?? 0`.
  const polarLast: number = polarLen > 0
    ? polarAngles[polarLen - 1]!
    : Infinity;
  const azimuthAngles: readonly number[] = hasDist
    ? (distribution!.azimuth ?? DEFAULT_AZIMUTH)
    : DEFAULT_AZIMUTH;
  const azLen: number = azimuthAngles.length;
  const distShares: readonly (readonly number[])[] = hasDist
    ? distribution!.shares
    : [];
  const symmetricDist: boolean = hasDist && azLen <= 1;
  const row0Shares: readonly number[] = symmetricDist
    ? (distShares[0] ?? EMPTY_ROW)
    : EMPTY_ROW;

  const hasPic: boolean = picture !== undefined;
  const picCols: number = hasPic ? picture!.columns : 0;
  const picColors: readonly IAutoMovieColor[] = hasPic ? picture!.colors : [];
  const picRows: number = hasPic ? Math.ceil(picColors.length / picCols) : 0;
  const picTanHalf: number = hasPic
    ? AutoMovieGeometryMath.tan(picture!.halfAngle * DEG_TO_RAD)
    : 1;
  const picHalfCols: number = picCols * 0.5;
  const picHalfRows: number = picRows * 0.5;
  const picMaxCol: number = picCols - 1;
  const picMaxRow: number = picRows - 1;
  const { radius, cosTurn, sinTurn, aroundDeg }: IPatternGrid = readPatternGrid();
  const pixelCount: number = edge * edge;

  let at: number = 0;
  for (let pixel: number = 0; pixel < pixelCount; ++pixel) {
    // The corners lie outside the disc; the filter at its rim still reads them.
    const polar: number = Math.min(radius[pixel]! * reach, Math.PI);

    let share: number = 1;
    if (hasDist) {
      const degrees: number = polar * RAD_TO_DEG;
      if (degrees > polarLast) {
        share = 0;
      } else {
        // Binary search for first `polarAngles[lo] >= degrees`.
        let lo: number = 0;
        let hi: number = polarLen;
        while (lo < hi) {
          const mid: number = (lo + hi) >>> 1;
          if (polarAngles[mid]! >= degrees) hi = mid;
          else lo = mid + 1;
        }
        if (symmetricDist) {
          if (lo <= 0 || lo === polarLen) {
            share = row0Shares[0] ?? 0;
          } else {
            const from: number = polarAngles[lo - 1]!;
            const to: number = polarAngles[lo]!;
            const low: number = row0Shares[lo - 1] ?? 0;
            const high: number = row0Shares[lo] ?? 0;
            share = low + ((high - low) * (degrees - from)) / (to - from);
          }
        } else {
          const around: number = aroundDeg[pixel]!;
          // Binary search for first `azimuthAngles[aLo] > around`.
          let aLo: number = 0;
          let aHi: number = azLen;
          while (aLo < aHi) {
            const mid: number = (aLo + aHi) >>> 1;
            if (azimuthAngles[mid]! > around) aHi = mid;
            else aLo = mid + 1;
          }
          const after: number = aLo === azLen ? 0 : aLo;
          const before: number = (after + azLen - 1) % azLen;
          const span: number =
            (azimuthAngles[after]! - azimuthAngles[before]! + 360) % 360;
          const way: number =
            (around - azimuthAngles[before]! + 360) % 360;
          const beforeRow: readonly number[] = distShares[before] ??
            EMPTY_ROW;
          const afterRow: readonly number[] = distShares[after] ?? EMPTY_ROW;
          let lowShare: number;
          let highShare: number;
          if (lo <= 0 || lo === polarLen) {
            lowShare = beforeRow[0] ?? 0;
            highShare = afterRow[0] ?? 0;
          } else {
            const from: number = polarAngles[lo - 1]!;
            const to: number = polarAngles[lo]!;
            const delta: number = degrees - from;
            const invSpan: number = to - from;
            const b0: number = beforeRow[lo - 1] ?? 0;
            const b1: number = beforeRow[lo] ?? 0;
            lowShare = b0 + ((b1 - b0) * delta) / invSpan;
            const a0: number = afterRow[lo - 1] ?? 0;
            const a1: number = afterRow[lo] ?? 0;
            highShare = a0 + ((a1 - a0) * delta) / invSpan;
          }
          share =
            span === 0
              ? lowShare
              : lowShare + ((highShare - lowShare) * way) / span;
        }
      }
    }

    if (!hasPic) {
      const encoded: number = THREE.DataUtils.toHalfFloat(
        Math.min(share, 65504),
      );
      texels[at] = encoded;
      texels[at + 1] = encoded;
      texels[at + 2] = encoded;
      texels[at + 3] = oneHalf;
      at += 4;
      continue;
    }

    if (polar >= HALF_PI) {
      const dark: number = THREE.DataUtils.toHalfFloat(share * 0);
      texels[at] = dark;
      texels[at + 1] = dark;
      texels[at + 2] = dark;
      texels[at + 3] = oneHalf;
      at += 4;
      continue;
    }

    const out: number =
      ((AutoMovieGeometryMath.tan(polar) / picTanHalf) * picRows) / 2;
    const px: number = picHalfCols + out * cosTurn[pixel]!;
    const py: number = picHalfRows - out * sinTurn[pixel]!;
    if (px < 0 || px > picCols || py < 0 || py > picRows) {
      const dark: number = THREE.DataUtils.toHalfFloat(share * 0);
      texels[at] = dark;
      texels[at + 1] = dark;
      texels[at + 2] = dark;
      texels[at + 3] = oneHalf;
      at += 4;
      continue;
    }

    const left: number = Math.floor(px - 0.5);
    const top: number = Math.floor(py - 0.5);
    const wLeft: number = left + 1.5 - px;
    const wRight: number = px - 0.5 - left;
    const wTop: number = top + 1.5 - py;
    const wBot: number = py - 0.5 - top;
    const c0: number = left < 0 ? 0 : left > picMaxCol ? picMaxCol : left;
    const c1: number =
      left + 1 < 0 ? 0 : left + 1 > picMaxCol ? picMaxCol : left + 1;
    const r0: number = top < 0 ? 0 : top > picMaxRow ? picMaxRow : top;
    const r1: number =
      top + 1 < 0 ? 0 : top + 1 > picMaxRow ? picMaxRow : top + 1;

    let sr: number = 0;
    let sg: number = 0;
    let sb: number = 0;
    const col00: IAutoMovieColor | undefined = picColors[r0 * picCols + c0];
    if (col00 !== undefined) {
      const w: number = wLeft * wTop;
      sr += w * col00.r;
      sg += w * col00.g;
      sb += w * col00.b;
    }
    const col01: IAutoMovieColor | undefined = picColors[r1 * picCols + c0];
    if (col01 !== undefined) {
      const w: number = wLeft * wBot;
      sr += w * col01.r;
      sg += w * col01.g;
      sb += w * col01.b;
    }
    const col10: IAutoMovieColor | undefined = picColors[r0 * picCols + c1];
    if (col10 !== undefined) {
      const w: number = wRight * wTop;
      sr += w * col10.r;
      sg += w * col10.g;
      sb += w * col10.b;
    }
    const col11: IAutoMovieColor | undefined = picColors[r1 * picCols + c1];
    if (col11 !== undefined) {
      const w: number = wRight * wBot;
      sr += w * col11.r;
      sg += w * col11.g;
      sb += w * col11.b;
    }

    texels[at] = THREE.DataUtils.toHalfFloat(Math.min(share * sr, 65504));
    texels[at + 1] = THREE.DataUtils.toHalfFloat(Math.min(share * sg, 65504));
    texels[at + 2] = THREE.DataUtils.toHalfFloat(Math.min(share * sb, 65504));
    texels[at + 3] = oneHalf;
    at += 4;
  }
}
