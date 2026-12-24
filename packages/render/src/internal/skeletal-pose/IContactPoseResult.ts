import type { AutoMovieGeometryImplicitSkinning } from "@automovie/geometry";

/** What one pose did to a contact skin's rest surface. */
export interface IContactPoseResult {
  /** Everything the result was computed from, by `readContactPoseKey`. */
  readonly key: readonly (string | number)[];

  /** Corrective displacements, xyz per source vertex; undefined for none. */
  offsets: Float64Array | undefined;

  /** Regions the projection visited. */
  regions: number;

  /** Source vertices the contact moved. */
  vertices: Int32Array;

  /** Rest displacement of each entry of `vertices`, xyz. */
  positions: Float64Array;

  /** What the surface does not meet; undefined where it meets all. */
  missed: AutoMovieGeometryImplicitSkinning.IDisplacement["missed"];
}
