import type { AutoMovieGeometrySeparationOperations } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";

/** A convex solid of a link. */
export interface IClearanceConvex {
  readonly type: "convex";
  readonly solid: Exclude<IAutoMovieRigSolid, { readonly kind: "mesh" | "terrain" }>;
  readonly corners: AutoMovieGeometrySeparationOperations.ISeparationCore;
  /** Metres by which the corners stand out of the solid at most. 0 but for a cylinder. */
  readonly spread: number;
  /** Support excess of a supplied outer hull over its affine capsule, in metres. */
  readonly enclosure?: number;
}
