import * as THREE from "three";

import type { ICollisionDepth } from "./ICollisionDepth";

export interface IDeepestPoint extends ICollisionDepth {
  readonly point: THREE.Vector3;
}
