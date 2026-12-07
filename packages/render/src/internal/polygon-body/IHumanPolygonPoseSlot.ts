import type * as THREE from "three";

/** One opening bone and the drawing groups bound to it. */
export interface IHumanPolygonPoseSlot {
  /** The bone's name. */
  bone: string;

  /** The bound surface and diagnostic groups, if the drawing has any. */
  targets: readonly THREE.Object3D[] | undefined;
}
