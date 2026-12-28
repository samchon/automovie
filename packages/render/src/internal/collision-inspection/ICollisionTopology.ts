import type { AutoMoviePhysicsSurfaceCrossing } from "@automovie/physics";
import type * as THREE from "three";

import type { ITriangleReading } from "./ITriangleReading";

/**
 * The drawn triangle list of one geometry in its own space.
 */
export interface ICollisionTopology {
  /**
   * Rest positions of the geometry.
   */
  readonly positions:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute;

  /**
   * Drawn triangle vertex indices in the geometry's own index space.
   */
  readonly triangles: Uint32Array;

  /**
   * Rest bounds of the drawn vertices.
   */
  readonly bounds: THREE.Box3;

  /**
   * Every drawn edge, merged by rest position, is traversed equally in both
   * directions.
   */
  readonly closed: boolean;

  /** How the triangles were read, which the next pose of the geometry takes over. Absent for triangles of no geometry. */
  readonly reading?: ITriangleReading;

  /** The triangles as physics takes them, made when a pair first asks for them. */
  crossing?: AutoMoviePhysicsSurfaceCrossing.IShape;
}
