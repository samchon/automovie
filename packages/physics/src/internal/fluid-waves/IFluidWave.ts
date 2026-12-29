/**
 * One admitted Gerstner wave with its unit-bearing products precomputed:
 * wavevector, radian phase, angular frequency, horizontal reach, slope,
 * and rise and travel rates.
 */
export interface IFluidWave {
  amplitude: number;
  kx: number;
  kz: number;
  phase: number;
  frequency: number;
  shiftX: number;
  shiftZ: number;
  slopeX: number;
  slopeZ: number;
  riseRate: number;
  travelX: number;
  travelZ: number;
}
