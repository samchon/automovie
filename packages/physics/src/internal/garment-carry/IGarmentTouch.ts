import type { AutoMovieGeometryMeshFollow } from "@automovie/geometry";
import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import type { IGarmentRise } from "./IGarmentRise";

/** What a point of the cloth touches in the pose that was read last. */
export interface IGarmentTouch {
  /** The same posed triangles and hierarchy that the point queries read. */
  readonly surface: () => ISurface;

  /** Greatest extra reach in metres for varying thickness, for spatial exclusion only. */
  readonly extra?: number;

  /** Read the surface in a pose. The array stays in use until the next pose. */
  readonly pose: (positions: ArrayLike<number>) => void;

  /** The face nearest to a point in the neutral pose, which the point belongs to from then on. */
  readonly own: (x: number, y: number, z: number) => number;

  /**
   * Walk over the surface from a face to the place where no neighbour lies
   * nearer, so that skin on the other side of a fold is not taken for the
   * point's own.
   *
   * @param place Receives the place and the unit normal out of the surface there.
   *   A seventh slot receives the change in half thickness from the base, an eighth the face.
   * @returns The distance in metres, negative below the surface, and `Infinity`
   *   past a free edge.
   */
  readonly near: (
    from: number,
    x: number,
    y: number,
    z: number,
    place: Float64Array,
  ) => number;

  /**
   * Read the nearest support strictly inside the radius before rounding its
   * signed distance. A result equal to the radius can therefore be inside.
   * Return `Infinity` for no support, including exact equality at the limit.
   */
  readonly any: (
    x: number,
    y: number,
    z: number,
    reach: number,
    place: Float64Array,
  ) => number;

  /** Read which point of the surface stands farthest out through a flat triangle over it, as {@link IGarmentRise} tells. */
  readonly rise: (
    from: number,
    triangle: ArrayLike<number>,
    up: ArrayLike<number>,
    reach: number,
    out: Float64Array,
  ) => number;
}

interface ISurface {
  readonly positions: ArrayLike<number>;
  readonly indices: Uint32Array;
  readonly offsets: Float64Array | undefined;
  readonly boxes: IAutoMovieMeshQueryHierarchy<AutoMovieGeometryMeshFollow.IEntry>;
}
