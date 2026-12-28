import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ILightPatternGrid } from "./ILightPatternGrid";
import { LIGHT_PATTERN_EDGE } from "./LIGHT_PATTERN_EDGE";

const RAD_TO_DEG: number = 180 / Math.PI;

let cachedGrid: ILightPatternGrid | undefined;

/**
 * Return the precomputed polar radius and azimuth tables for the
 * `LIGHT_PATTERN_EDGE` × `LIGHT_PATTERN_EDGE` light-pattern grid, building it
 * once and reusing it across all fills.
 */
export function readLightPatternGrid(): ILightPatternGrid {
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
