import type { GarmentPoint } from "./GarmentPoint";

/** A place on the neckline, with the trunk's outer normal and the way into its cloth. */
export interface IGarmentFoot {
  readonly foot: GarmentPoint;
  readonly normal: GarmentPoint;
  readonly inward: GarmentPoint;
}
