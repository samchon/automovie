import * as THREE from "three";

import type { ICollectCollisionPartsAssembly } from "./ICollectCollisionPartsAssembly";

/**
 * An object waiting in the collection traversal, with the assembly it is under.
 */
export interface ICollectCollisionPartsPendingItem {
  object: THREE.Object3D;
  anchor: THREE.Object3D;
  base: string;
  indices: string;
  assembly?: ICollectCollisionPartsAssembly;
}
