import * as THREE from "three";

import { drawsOpaque } from "../collision-inspection/drawsOpaque";
import { readSubsurfaceRadius } from "../subsurface-scattering/readSubsurfaceRadius";
import { isShaderMaterial } from "../three-kinds/isShaderMaterial";

/**
 * Whether an instance gives the picture and the shadows of a mesh.
 *
 * It does when nothing but the mesh's place tells it from another mesh of the same
 * geometry and material, and when the order of the two is not seen. Blended and
 * overlaid surfaces, morphs, skins, a hook or shadow material of the mesh's own and
 * light that is spread for each surface therefore stay out.
 */
export function isRepeatable(
  object: THREE.Object3D,
): object is THREE.Mesh<THREE.BufferGeometry, THREE.Material> {
  // A subclass draws itself in its own way.
  if (object.constructor !== THREE.Mesh) return false;
  const mesh: THREE.Mesh = object as THREE.Mesh;
  const { geometry, material }: THREE.Mesh = mesh;
  if (Array.isArray(material)) return false;
  return (
    material.visible &&
    drawsOpaque(material) &&
    material.depthTest &&
    material.depthWrite &&
    !material.stencilWrite &&
    !isShaderMaterial(material) &&
    material.onBeforeRender === THREE.Material.prototype.onBeforeRender &&
    readSubsurfaceRadius(material) === 0 &&
    mesh.layers.mask !== 0 &&
    mesh.renderOrder === 0 &&
    mesh.frustumCulled &&
    mesh.customDepthMaterial === undefined &&
    mesh.customDistanceMaterial === undefined &&
    mesh.onBeforeRender === THREE.Object3D.prototype.onBeforeRender &&
    mesh.onAfterRender === THREE.Object3D.prototype.onAfterRender &&
    mesh.onBeforeShadow === THREE.Object3D.prototype.onBeforeShadow &&
    mesh.onAfterShadow === THREE.Object3D.prototype.onAfterShadow &&
    Object.keys(geometry.morphAttributes).length === 0 &&
    !(geometry instanceof THREE.InstancedBufferGeometry)
  );
}
