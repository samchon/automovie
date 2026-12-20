/**
 * One admitted Gerstner wave with its unit-bearing products precomputed:
 * wavevector, radian phase, angular frequency, horizontal reach, slope,
 * rise and travel rates, and the steepness Jacobian terms.
 */
export interface IWaterSurfaceWave {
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
  xx: number;
  xz: number;
  zz: number;
}
