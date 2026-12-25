import type * as THREE from "three";

import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import { readBoundFormationClip } from "../formation-instancing/readBoundFormationClip";
import { readFormationClipDeformation } from "../formation-instancing/readFormationClipDeformation";
import { DUAL_QUATERNION_DEFORMATION } from "../skeletal-pose/DUAL_QUATERNION_DEFORMATION";
import { SKIN_NORMAL_DEFORMATION } from "../skeletal-pose/SKIN_NORMAL_DEFORMATION";
import { SKIN_REST_DEFORMATION } from "../skeletal-pose/SKIN_REST_DEFORMATION";
import { SPARSE_MORPH_DEFORMATION } from "../skeletal-pose/SPARSE_MORPH_DEFORMATION";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import { WIND_BEND_DEFORMATIONS } from "../wind-bend/WIND_BEND_DEFORMATIONS";

/**
 * Count how many bound GPU vertex deformations on `mesh` a surface overlay can
 * follow by inheriting the carrier's weights and vertex program.
 */
export function countFollowedCarrierDeformations(mesh: THREE.Mesh): number {
  const deformations: readonly IVertexDeformation[] = readVertexDeformations(mesh);
  if (deformations.length === 0) return 0;
  const clip: IAutoMovieRenderFormationClip | null = readBoundFormationClip(mesh);
  const clipDeformation: IVertexDeformation | null =
    clip !== null &&
    mesh.geometry.hasAttribute("automovieRows") &&
    mesh.geometry.hasAttribute("automovieShares")
      ? readFormationClipDeformation(clip)
      : null;
  const windReady: boolean =
    mesh.geometry.hasAttribute("automovieBendBase") &&
    mesh.geometry.hasAttribute("automovieBendTip");
  const skinned: boolean = isSkinnedMesh(mesh);
  let followed: number = 0;
  for (const deformation of deformations)
    if (
      (skinned &&
        (deformation === DUAL_QUATERNION_DEFORMATION ||
          deformation === SKIN_REST_DEFORMATION ||
          deformation === SKIN_NORMAL_DEFORMATION)) ||
      deformation === SPARSE_MORPH_DEFORMATION ||
      (clipDeformation !== null && deformation === clipDeformation) ||
      (windReady && WIND_BEND_DEFORMATIONS.has(deformation))
    )
      ++followed;
  return followed;
}
