import type { GarmentPoint } from "./GarmentPoint";

/** A place on the neckline, with the trunk's outer normal and the way into its cloth. */
export interface IGarmentFoot {
  readonly foot: GarmentPoint;
  readonly normal: GarmentPoint;
  readonly inward: GarmentPoint;

  /** Metres that the trunk's cloth starts before its place there, where one front lies on the other. */
  readonly lift: number;
}
