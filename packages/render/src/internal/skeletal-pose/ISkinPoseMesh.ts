import type { IAutoMovieMeshSkin } from "@automovie/interface";
import * as THREE from "three";

import type { ISkinPoseTemplate } from "./ISkinPoseTemplate";
import type { SKIN_POSE_TEMPLATE } from "./SKIN_POSE_TEMPLATE";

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
  readonly [SKIN_POSE_TEMPLATE]?: ISkinPoseTemplate;

  /**
   * Blend the shader draws this skin with.
   */
  method: NonNullable<IAutoMovieMeshSkin["method"]>;
}
