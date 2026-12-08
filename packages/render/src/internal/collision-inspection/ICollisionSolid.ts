import * as THREE from "three";

import type { ICollisionDepth } from "./ICollisionDepth";
import type { ICollisionWitnessBudget } from "./ICollisionWitnessBudget";
import type { IEdgeQueryResult } from "./IEdgeQueryResult";

/**
 * A solid a drawn surface vertex or edge can be tested against.
 */
export interface ICollisionSolid {
  /**
   * World bounds of the solid, or null when its distance is cheap everywhere.
   */
  readonly bounds: THREE.Box3 | null;
  /**
   * Pose error of the solid's surface in world metres.
   */
  readonly error: number;
  /**
   * Triangle visits one point query costs.
   */
  readonly cost: number;
  /**
   * Signed distance of a point, negative inside, with the joint of the
   * nearest surface.
   */
  readonly distance: (point: THREE.Vector3) => ICollisionDepth;
  /**
   * The deepest point of a segment, or null when the segment cannot pass
   * the limit. Exhausted triangle work defers the query.
   */
  readonly deepest: (
    a: THREE.Vector3,
    b: THREE.Vector3,
    limit: number,
    budget: ICollisionWitnessBudget,
  ) => IEdgeQueryResult;
}
