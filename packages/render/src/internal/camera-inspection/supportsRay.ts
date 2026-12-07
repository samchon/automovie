import {
  LessEqualDepth,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
  MeshStandardMaterial,
  NoBlending,
  NormalBlending,
  Object3D,
} from "three";

import { hasMaterialDisplacement } from "../displayed-geometry/hasMaterialDisplacement";
import { isMaterial } from "../three-kinds/isMaterial";
import { isMeshBasicMaterial } from "../three-kinds/isMeshBasicMaterial";
import { isMeshLambertMaterial } from "../three-kinds/isMeshLambertMaterial";
import { isMeshPhongMaterial } from "../three-kinds/isMeshPhongMaterial";
import { isMeshStandardMaterial } from "../three-kinds/isMeshStandardMaterial";

/**
 * Admits the native raycast only for the matching ordinary opaque depth path.
 */
export function supportsRay(mesh: Mesh): boolean {
  if (
    mesh.constructor !== Mesh ||
    mesh.raycast !== Mesh.prototype.raycast ||
    mesh.getVertexPosition !== Mesh.prototype.getVertexPosition ||
    mesh.onBeforeRender !== Object3D.prototype.onBeforeRender ||
    mesh.onAfterRender !== Object3D.prototype.onAfterRender ||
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
    ![
      MeshBasicMaterial,
      MeshStandardMaterial,
      MeshLambertMaterial,
      MeshPhongMaterial,
    ].some((type): boolean => type === material.constructor)
  )
    return false;
  return (
    material.onBeforeCompile === Material.prototype.onBeforeCompile &&
    material.onBeforeRender === Material.prototype.onBeforeRender &&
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
