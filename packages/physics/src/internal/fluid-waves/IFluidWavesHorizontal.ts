import type { IFluidWavesPlanPoint } from "./IFluidWavesPlanPoint";

/**
 * The inverse residual at a trial rest offset with the symmetric horizontal
 * Jacobian entries there.
 */
export interface IFluidWavesHorizontal extends IFluidWavesPlanPoint {
  xx: number;
  xz: number;
  zz: number;
}
