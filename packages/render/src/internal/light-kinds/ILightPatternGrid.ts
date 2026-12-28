/** Precomputed per-pixel polar radius and azimuth tables for a square light pattern map. */
export interface ILightPatternGrid {
  readonly radius: Float64Array;
  readonly cosTurn: Float64Array;
  readonly sinTurn: Float64Array;
  readonly aroundDeg: Float64Array;
}
