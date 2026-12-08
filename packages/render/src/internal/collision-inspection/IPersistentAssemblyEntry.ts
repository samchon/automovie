import type { IAutoMovieSceneCollision } from "@automovie/interface";
import type * as THREE from "three";

import type { IAssemblyPart } from "./IAssemblyPart";
import type { IBoundAssemblyPart } from "./IBoundAssemblyPart";

/**
 * Tracked rigid assembly root inside a persistent collision world.
 *
 * Stores the root and member world matrices from the last evaluation so group
 * splits and hinged contacts are recomputed only when a member moves relative
 * to its root (MuJoCo `body_weldid`, `da8449a12f4c`,
 * `src/engine/engine_collision_driver.c:517-523`).
 */
export interface IPersistentAssemblyEntry {
  readonly root: THREE.Object3D;
  readonly path: string;
  readonly record: readonly IAssemblyPart[];
  readonly bound: readonly IBoundAssemblyPart[] | undefined;
  readonly memberProxyIndices: readonly number[];
  readonly rootElements: Float64Array;
  readonly memberElements: Float64Array;
  groupsByObject: Map<THREE.Object3D, IAutoMovieSceneCollision.IGroup>;
  hinged: boolean;
}
