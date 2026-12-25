import type * as THREE from "three";

import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import { readFormationClipDeformation } from "./readFormationClipDeformation";

/**
 * Bind a cycle to the mesh that marches by it: to every pass as a vertex
 * deformation, and to the CPU readers that place members as the cycle itself.
 */
export function bindFormationClip(
  mesh: THREE.Mesh,
  cycle: IAutoMovieRenderFormationClip,
): void {
  mesh.userData.automovieFormationClip = cycle;
  bindVertexDeformations(mesh, [readFormationClipDeformation(cycle)]);
}
