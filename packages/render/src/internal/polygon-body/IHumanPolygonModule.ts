import type * as THREE from "three";

/** One built polygon module: its group, diagnostic group and surface mesh. */
export interface IHumanPolygonModule {
  /** The module's group. */
  group: THREE.Group;

  /** The module's diagnostic group. */
  diagnostic: THREE.Group;

  /** The module's surface mesh. */
  part: THREE.Mesh;
}
