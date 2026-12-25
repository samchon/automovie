import type { GarmentPoint } from "./GarmentPoint";
import type { garmentProbe } from "./garmentProbe";

/** Prepared distance reader for a garment obstacle surface, with optional deferred winding probe. */
export interface IGarmentDistance {
  (point: GarmentPoint): IGarmentDistance.INearest;
  readonly [garmentProbe]?: (point: GarmentPoint) => IGarmentDistance.IProbe;
}
export namespace IGarmentDistance {
  /** The nearest place of a surface to a point. */
  export interface INearest {
    /** Metres to it, negative from inside. */
    readonly gap: number;
    readonly at: GarmentPoint;
    /** Unit normal of the surface there. */
    readonly normal: GarmentPoint;
    /** Unit way that leads out from the surface through the point. */
    readonly out: GarmentPoint;
  }

  /** Raw signed-distance reading whose winding sign and outward unit vector resolve lazily on demand. */
  export interface IProbe {
    readonly distance: number;
    readonly signedDistance: number;
    /** Resolve signed gap via winding (cached per probe instance). */
    resolveGap(): number;
    /** Resolve outward unit direction for the signed gap (cached per probe instance). */
    resolveOut(): GarmentPoint;
  }
}
