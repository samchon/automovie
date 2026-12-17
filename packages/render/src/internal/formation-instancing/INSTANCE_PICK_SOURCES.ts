import type * as THREE from "three";

import type { IInstancePickSource } from "./IInstancePickSource";

/** Only the builder can certify a batch. User data and clones convey no identity. */
export const INSTANCE_PICK_SOURCES: WeakMap<THREE.InstancedMesh, IInstancePickSource> =
  new WeakMap();
