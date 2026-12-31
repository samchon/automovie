import type { IRates } from "./IRates";

/** How fast the surface of waves can change below or above a place that goes over them. */
export interface IWaveRates {
  /** Its height above the mean level, metres. */
  readonly height: IRates;

  /** Its unit normal, in the axes of the waves. */
  readonly normal: IRates;

  /** The speed of the water there, in these axes, metres per second. */
  readonly flow: IRates;
}
