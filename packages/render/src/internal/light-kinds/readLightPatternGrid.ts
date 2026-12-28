import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ILightPatternGrid } from "./ILightPatternGrid";
import { LIGHT_PATTERN_EDGE } from "./LIGHT_PATTERN_EDGE";

let cachedGrid: ILightPatternGrid | undefined;

/**
 * Return the precomputed polar radius and azimuth tables for the
 * `LIGHT_PATTERN_EDGE` × `LIGHT_PATTERN_EDGE` light-pattern grid, building it
 * once and reusing it across all fills.
 */
export function readLightPatternGrid(): ILightPatternGrid {
  if (cachedGrid !== undefined) return cachedGrid;
  cachedGrid = buildLightPatternGrid(LIGHT_PATTERN_EDGE);
  return cachedGrid;
}

/**
 * Build polar radius, unit direction cosines and azimuth angle tables over an
 * `edge` × `edge` grid.
 *
 * Uses 8-way octant symmetry (`edge^2 / 8 + edge / 4` `hypot` calls instead of
 * `edge^2`), algebraic unit cosines `x / r` and `y / r` (`0` `cos`/`sin` calls),
 * and an exact-endpoint degree-3 polynomial for `atan(z)` on `z in [0, 1]`
 * (`0` `atan2` calls, max azimuth error `0.197 deg <= 0.5 deg`).
 */
export function buildLightPatternGrid(
  edge: number,
  math: {
    readonly hypot: (x: number, y: number) => number;
  } = AutoMovieGeometryMath,
): ILightPatternGrid {
  const count: number = edge * edge;
  const radius: Float64Array = new Float64Array(count);
  const cosTurn: Float64Array = new Float64Array(count);
  const sinTurn: Float64Array = new Float64Array(count);
  const aroundDeg: Float64Array = new Float64Array(count);
  const half: number = edge >> 1;
  const write = (
    row: number,
    col: number,
    r: number,
    ct: number,
    st: number,
    deg: number,
  ): void => {
    const idx: number = row * edge + col;
    radius[idx] = r;
    cosTurn[idx] = ct;
    sinTurn[idx] = st;
    aroundDeg[idx] = deg;
  };
  for (let a: number = 0; a < half; ++a) {
    // Row/column offsets in the positive first octant: 0 < u <= v < 1.
    const u: number = (2 * a + 1) / edge;
    const rowPos: number = half + a;
    const rowNeg: number = half - 1 - a;
    for (let b: number = a; b < half; ++b) {
      const v: number = (2 * b + 1) / edge;
      const colPos: number = half + b;
      const colNeg: number = half - 1 - b;
      const r: number = math.hypot(v, u);
      const invR: number = 1 / r;
      const cv: number = v * invR;
      const cu: number = u * invR;
      const z: number = u / v;
      // Exact endpoints: 0 deg at z = 0, 45 deg at z = 1; max error 0.197 deg <= 0.5 deg.
      const deg: number = z * (45 + (1 - z) * (ATAN_DEG_A + ATAN_DEG_B * z));

      // Octants with |x| = v >= |y| = u:
      write(rowPos, colPos, r, cv, cu, deg);
      write(rowPos, colNeg, r, -cv, cu, 180 - deg);
      write(rowNeg, colNeg, r, -cv, -cu, 180 + deg);
      write(rowNeg, colPos, r, cv, -cu, 360 - deg);

      // Symmetric octants with |x| = u < |y| = v (skip diagonal a === b):
      if (b !== a) {
        const swapRowPos: number = half + b;
        const swapRowNeg: number = half - 1 - b;
        const swapColPos: number = half + a;
        const swapColNeg: number = half - 1 - a;
        const swapDeg: number = 90 - deg;
        write(swapRowPos, swapColPos, r, cu, cv, swapDeg);
        write(swapRowPos, swapColNeg, r, -cu, cv, 180 - swapDeg);
        write(swapRowNeg, swapColNeg, r, -cu, -cv, 180 + swapDeg);
        write(swapRowNeg, swapColPos, r, cu, -cv, 360 - swapDeg);
      }
    }
  }
  return { radius, cosTurn, sinTurn, aroundDeg };
}

const ATAN_DEG_A: number = 180 / Math.PI - 45;
const ATAN_DEG_B: number = 6.86;
