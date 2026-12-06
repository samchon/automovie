import type { Quaternion, Vector3 } from "three";

/** The reused decomposition of a polygon drawing's rigid parent world frame. */
export interface IPolygonShotParentFrame {
  /** The parent's world position. */
  position: Vector3;

  /** The parent's world rotation. */
  rotation: Quaternion;

  /** The parent's world scale. */
  scale: Vector3;
}
