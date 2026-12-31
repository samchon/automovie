/**
 * Prepacked column-oriented wave table handed from `prepareFluidWaves` to
 * `prepareWaveSum` without allocating intermediate per-wave objects.
 */
export interface IPackedWaveTable {
  readonly count: number;
  readonly ampArr: Float64Array;
  readonly kxArr: Float64Array;
  readonly kzArr: Float64Array;
  readonly phaseArr: Float64Array;
  readonly freqArr: Float64Array;
  readonly shiftXArr: Float64Array;
  readonly shiftZArr: Float64Array;
  readonly slopeXArr: Float64Array;
  readonly slopeZArr: Float64Array;
  readonly riseRateArr: Float64Array;
  readonly travelXArr: Float64Array;
  readonly travelZArr: Float64Array;
}
