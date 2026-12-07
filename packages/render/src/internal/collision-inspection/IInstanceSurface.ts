import * as THREE from "three";

import type { ICollisionTopology } from "./ICollisionTopology";

/** The shared topology and local bounds of an instanced batch's geometry. */
export interface IInstanceSurface {
  readonly topology: ICollisionTopology | null;
  readonly local: THREE.Box3 | null;
}
