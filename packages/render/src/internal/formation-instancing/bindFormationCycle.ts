import type * as THREE from "three";

import type { IAutoMovieRenderFormationCycle } from "../../scene/formation/IAutoMovieRenderFormationCycle";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import { readFormationCycleDeformation } from "./readFormationCycleDeformation";

/**
 * Bind a cycle to the mesh that marches by it: to every pass as a vertex
 * deformation, and to the CPU readers that place members as the cycle itself.
 */
export function bindFormationCycle(
  mesh: THREE.Mesh,
  cycle: IAutoMovieRenderFormationCycle,
): void {
  mesh.userData.automovieFormationCycle = cycle;
  bindVertexDeformations(mesh, [readFormationCycleDeformation(cycle)]);
}
