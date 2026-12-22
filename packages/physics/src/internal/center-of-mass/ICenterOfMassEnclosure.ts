import type { AutoMovieGeometryOutwardIntervalOperations as Outward } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** World centre of mass with outward-rounded binary64 coordinate enclosures. */
export interface ICenterOfMassEnclosure {
  /** Nominal binary64 world centre of mass in metres. */
  readonly center: IAutoMovieVector3;

  /** Certified outward-rounded enclosure `[lo, hi]` for world X in metres. */
  readonly x: Outward.IOutwardInterval;

  /** Certified outward-rounded enclosure `[lo, hi]` for world Y in metres. */
  readonly y: Outward.IOutwardInterval;

  /** Certified outward-rounded enclosure `[lo, hi]` for world Z in metres. */
  readonly z: Outward.IOutwardInterval;

  /** Total positive mass in kilograms. */
  readonly mass: number;
}
