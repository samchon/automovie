import * as THREE from "three";

import type { IInspectionTrailRead } from "./IInspectionTrailRead";

/** Where the object of one path stood at a sampled second. */
export interface ITrailPlace {
  readonly object: THREE.Object3D;

  /** Its ancestors, nearest first. */
  readonly parents: readonly THREE.Object3D[];

  /** Its origin in world metres. */
  readonly origin: THREE.Vector3;

  /** What else was read of it there. */
  readonly reading: IInspectionTrailRead | undefined;
}
