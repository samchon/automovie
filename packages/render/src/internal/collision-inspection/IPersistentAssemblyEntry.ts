import type * as THREE from "three";

import type { ICollisionSceneAssembly } from "./ICollisionSceneAssembly";

/**
 * A built model inside a persistent collision world, with the groups of its parts
 * that the world was built with.
 *
 * Its matrices are kept as they were last read, so the groups are read again only
 * when the model or a part moved (MuJoCo `body_weldid`, `da8449a12f4c`,
 * `src/engine/engine_collision_driver.c:517-523`).
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): the bodies welded to
 * one root
 */
export interface IPersistentAssemblyEntry extends ICollisionSceneAssembly {
  /** Every part, group after group. */
  readonly parts: readonly THREE.Object3D[];

  /** The world matrices of the model and then of each part. */
  readonly elements: Float64Array;
}
