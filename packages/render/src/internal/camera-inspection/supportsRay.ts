import {
  LessEqualDepth,
  NoBlending,
  NormalBlending,
  type Material,
  type Mesh,
} from "three";

import { hasMaterialDisplacement } from "../displayed-geometry/hasMaterialDisplacement";
import { isMaterial } from "../three-kinds/isMaterial";
import { isMeshBasicMaterial } from "../three-kinds/isMeshBasicMaterial";
import { isMeshLambertMaterial } from "../three-kinds/isMeshLambertMaterial";
import { isMeshPhongMaterial } from "../three-kinds/isMeshPhongMaterial";
import { isMeshStandardMaterial } from "../three-kinds/isMeshStandardMaterial";
import type { ICameraThreeRuntime } from "./ICameraThreeRuntime";
import { STOCK_CAMERA_THREE } from "./STOCK_CAMERA_THREE";

/**
 * Admits the native raycast only for the matching ordinary opaque depth path.
 */
export function supportsRay(
  mesh: Mesh,
  runtimes: readonly ICameraThreeRuntime[] = STOCK_CAMERA_THREE,
): boolean {
  if (
    !runtimes.some(({ Mesh, Object3D }: ICameraThreeRuntime): boolean =>
      mesh.constructor === Mesh &&
      mesh.raycast === Mesh.prototype.raycast &&
      mesh.getVertexPosition === Mesh.prototype.getVertexPosition &&
      mesh.onBeforeRender === Object3D.prototype.onBeforeRender &&
      mesh.onAfterRender === Object3D.prototype.onAfterRender,
    ) ||
    mesh.geometry.morphAttributes.position?.length ||
    mesh.geometry.getAttribute("position") === undefined
  )
    return false;
  const material: Material | Material[] = mesh.material;
  if (
    !(
      isMaterial(material) &&
      (isMeshBasicMaterial(material) ||
        isMeshStandardMaterial(material) ||
        isMeshLambertMaterial(material) ||
        isMeshPhongMaterial(material))
    ) ||
    !runtimes.some((runtime: ICameraThreeRuntime): boolean =>
      [runtime.MeshBasicMaterial, runtime.MeshStandardMaterial, runtime.MeshLambertMaterial, runtime.MeshPhongMaterial]
        .some((type): boolean => type === material.constructor) &&
      material.onBeforeCompile === runtime.Material.prototype.onBeforeCompile &&
      material.onBeforeRender === runtime.Material.prototype.onBeforeRender,
    )
  )
    return false;
  return (
    material.precision === null &&
    (material.blending === NormalBlending ||
      material.blending === NoBlending) &&
    material.visible &&
    !material.transparent &&
    material.opacity === 1 &&
    material.alphaTest === 0 &&
    !material.alphaHash &&
    !material.alphaToCoverage &&
    !material.wireframe &&
    !material.polygonOffset &&
    !material.stencilWrite &&
    material.depthWrite &&
    material.depthTest &&
    material.depthFunc === LessEqualDepth &&
    material.colorWrite &&
    !material.clippingPlanes?.length &&
    !hasMaterialDisplacement(material)
  );
}
