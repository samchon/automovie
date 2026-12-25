import type * as THREE from "three";

import type { IBoundAssemblyPart } from "./IBoundAssemblyPart";

/**
 * Tracked rigid assembly root inside a persistent collision world.
 *
 * Stores the root and member world matrices from the last evaluation so group
 * splits and hinged contacts are recomputed only when a member moves relative
 * to its root (MuJoCo `body_weldid`, `da8449a12f4c`,
 * `src/engine/engine_collision_driver.c:517-523`).
 *
 * @reference [MuJoCo](https://github.com/google-deepmind/mujoco): the bodies welded to
 * one root
 */
export interface IPersistentAssemblyEntry {
  readonly root: THREE.Object3D;
  readonly bound: readonly IBoundAssemblyPart[] | undefined;
  readonly rootElements: Float64Array;
  readonly memberElements: Float64Array;
  /** Whether some of its parts moved apart since build. */
  readonly hinged: boolean;
}
