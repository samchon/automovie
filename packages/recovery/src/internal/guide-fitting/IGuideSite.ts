import type { IRadialPoint } from "./IRadialPoint";

/** An inserted longitudinal profile or the seam of the unmodified template. */
export interface IGuideSite extends IRadialPoint {
  profile?: readonly (readonly [number, number])[];
}
