import type { IAutoMovieMeshSkin } from "@automovie/interface";
import * as THREE from "three";

/**
 * What a pose reads from its mesh.
 */
export interface ISkinPoseMesh extends Pick<
  THREE.SkinnedMesh,
  | "geometry"
  | "skeleton"
  | "morphTargetInfluences"
  | "bindMatrix"
  | "bindMatrixInverse"
> {
  /**
   * Blend the shader draws this skin with.
   */
  method: NonNullable<IAutoMovieMeshSkin["method"]>;
}
