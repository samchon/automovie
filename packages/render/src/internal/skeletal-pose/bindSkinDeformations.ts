import type * as THREE from "three";

import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import { castVertexDeformations } from "../vertex-deformation/castVertexDeformations";
import type { ISkinDeformationProps } from "./ISkinDeformationProps";
import { listSkinDeformations } from "./listSkinDeformations";
import { readSparseMorphMesh } from "./readSparseMorphMesh";

/**
 * Bind one built mesh's morph and skin functions and give it the shadow
 * projections that evaluate them.
 *
 * @param own Receives each made shadow material for release with the mesh.
 */
export function bindSkinDeformations(
  mesh: THREE.Mesh,
  skin: Omit<ISkinDeformationProps, "sparseMorph">,
  own: (material: THREE.Material) => void,
): void {
  bindVertexDeformations(
    mesh,
    listSkinDeformations({ ...skin, sparseMorph: readSparseMorphMesh(mesh) }),
  );
  castVertexDeformations(mesh, own);
}
