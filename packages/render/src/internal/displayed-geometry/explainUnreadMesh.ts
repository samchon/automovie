import * as THREE from "three";

import { compileRenderShaderPatches } from "../material-textures/compileRenderShaderPatches";
import { DUAL_QUATERNION_DEFORMATION } from "../skeletal-pose/DUAL_QUATERNION_DEFORMATION";
import { SKIN_NORMAL_DEFORMATION } from "../skeletal-pose/SKIN_NORMAL_DEFORMATION";
import { SKIN_REST_DEFORMATION } from "../skeletal-pose/SKIN_REST_DEFORMATION";
import { SPARSE_MORPH_DEFORMATION } from "../skeletal-pose/SPARSE_MORPH_DEFORMATION";
import { readSparseMorphMesh } from "../skeletal-pose/readSparseMorphMesh";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isBatchedMesh } from "../three-kinds/isBatchedMesh";
import { isShaderMaterial } from "../three-kinds/isShaderMaterial";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import { hasMaterialDisplacement } from "./hasMaterialDisplacement";
import { matchesStockDisplayShader } from "./matchesStockDisplayShader";

/**
 * Why the triangles of a mesh, read on the CPU, are not the surface it draws, or
 * undefined when they are.
 *
 * How a surface is shaded does not matter. Whatever moves its vertices on the
 * GPU alone is bound to the mesh as a vertex deformation, and a program from
 * outside the engine may move them. A picture that cuts holes, a clipping plane
 * and a surface seen from inside leave another surface than the triangles.
 *
 * @param followed How many bound deformations the caller reads itself.
 */
export function explainUnreadMesh(
  mesh: THREE.Mesh,
  followed: number = 0,
): string | undefined {
  if (isBatchedMesh(mesh)) return "batched-mesh";
  const deformations: readonly IVertexDeformation[] = readVertexDeformations(
    mesh,
  );
  const readsPose: boolean = deformations.length > followed;
  // The mesh's own vertex reader evaluates its morphs and skin before collision.
  if (readsPose && !deformations.every((one) =>
    (one === SPARSE_MORPH_DEFORMATION && readSparseMorphMesh(mesh)) ||
    (isAutoMovieSkinnedMesh(mesh) && (
      (one === DUAL_QUATERNION_DEFORMATION && mesh.method === "dual-quaternion") ||
      one === SKIN_REST_DEFORMATION ||
      one === SKIN_NORMAL_DEFORMATION
    )),
  )) return "gpu-deformation";
  const materials: readonly THREE.Material[] = [mesh.material].flat();
  if (materials.length === 0) return "no-material";
  for (const material of materials) {
    const reason: string | undefined = explainMaterial(material);
    if (reason !== undefined) return reason;
    // A material swap can remove the patch while the CPU pose remains bound.
    if (readsPose && !matchesStockDisplayShader(mesh, material, "ray"))
      return "gpu-deformation";
  }
  return undefined;
}

function explainMaterial(
  material: THREE.Material & {
    readonly map?: THREE.Texture | null;
    readonly alphaMap?: THREE.Texture | null;
    readonly wireframe?: boolean;
  },
): string | undefined {
  const { transparent, opacity, alphaTest, alphaHash, map, alphaMap }: typeof material = material;
  if (
    !material.visible ||
    (transparent && opacity === 0) ||
    (alphaTest > 0 && opacity < alphaTest)
  )
    return "invisible-surface";
  if (
    isShaderMaterial(material) ||
    (material.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile &&
      material.onBeforeCompile !== compileRenderShaderPatches)
  )
    return "custom-vertex-program";
  if (material.wireframe === true) return "wireframe";
  if (hasMaterialDisplacement(material)) return "displacement-map";
  if (
    (transparent || alphaTest > 0 || alphaHash) &&
    ((map ?? null) !== null || (alphaMap ?? null) !== null)
  )
    return "cut-out-surface";
  if ((material.clippingPlanes?.length ?? 0) > 0) return "clipped-surface";
  if (material.side === THREE.BackSide) return "inner-surface";
  return undefined;
}
