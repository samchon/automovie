import * as THREE from "three";

import type { ICollisionDepth } from "./ICollisionDepth";
import type { ICollisionWitnessBudget } from "./ICollisionWitnessBudget";
import type { IEdgeQueryResult } from "./IEdgeQueryResult";
import type { IPosedSurface } from "./IPosedSurface";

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
   * Whether the solid carries per-vertex joint labels.
   */
  readonly hasLabels?: boolean;
  /**
   * Prove that every triangle of `other` is strictly farther than `margin` from
   * this closed solid's boundary (when this solid is a certified directed cycle).
   */
  readonly separateFrom?: (other: IPosedSurface, margin: number) => boolean;
  /**
   * Signed distance of a point, negative inside, with the joint of the
   * nearest surface. When `outsideCutoff` is true, an exterior point beyond
   * `error` may return a positive separation without computing its exact distance.
   */
  readonly distance: (
    point: THREE.Vector3,
    outsideCutoff?: boolean,
  ) => ICollisionDepth;
  /**
   * The deepest point of a segment, or null when the segment cannot pass
   * the limit. Exhausted triangle work defers the query.
   */
  readonly deepest: (
    a: THREE.Vector3,
    b: THREE.Vector3,
    limit: number,
    budget: ICollisionWitnessBudget,
    outsideHint?: boolean,
  ) => IEdgeQueryResult;
}
