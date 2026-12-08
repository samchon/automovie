import type * as THREE from "three";

/** The world frame a timed polygon drawing is placed at. */
export interface IHumanPolygonActorFrame {
  /** The frame's position. */
  position: THREE.Vector3;

  /** The frame's rotation. */
  rotation: THREE.Quaternion;
}
