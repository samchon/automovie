import type * as THREE from "three";

import { BLENDED_PROJECTIONS } from "../environment-lighting/BLENDED_PROJECTIONS";
import type { ILightPatternStore } from "../light-kinds/ILightPatternStore";
import { SCENE_LIGHT_PATTERNS_KEY } from "../light-kinds/SCENE_LIGHT_PATTERNS_KEY";
import { attachSceneLightPatterns } from "../light-kinds/attachSceneLightPatterns";
import { isMesh } from "../three-kinds/isMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { IOwnedResource } from "./IOwnedResource";

/**
 * Collect the resources a subtree owner may retire, before any disposal event
 * can mutate that subtree. Geometry, standard materials, custom shadow
 * materials and skinned meshes' skeletons are distinct by object identity,
 * including sharing across meshes. A skeleton is collected because its
 * disposal releases the bone texture the renderer allocates on first draw;
 * omitting it left that texture to the GPU until context loss. Skeletons come
 * last, after every geometry, material and texture.
 *
 * Textures are included only for a decoded subtree that owns them. A group
 * backed by a texture cache leaves those wrappers to the cache's independent
 * retirement. This collection does not acquire ownership of borrowed objects:
 * the caller must own the supplied subtree and its declared resource roles.
 * Texture collection covers direct material texture slots, as used by the
 * decoded standard-material previews. Shader uniform textures have their own
 * producer lifetime and are not acquired by this subtree collector.
 */
export function collectOwnedResources(
  group: THREE.Object3D,
  ownTextures: boolean = false,
): readonly IOwnedResource[] {
  const geometries: Set<
    THREE.BufferGeometry<
      THREE.NormalBufferAttributes,
      THREE.BufferGeometryEventMap
    >
  > = new Set<THREE.BufferGeometry>();
  const materials: Set<THREE.Material<THREE.MaterialEventMap>> =
    new Set<THREE.Material>();
  const textures: Set<THREE.Texture<unknown, THREE.TextureEventMap>> =
    new Set<THREE.Texture>();
  const skeletons: Set<THREE.Skeleton> = new Set<THREE.Skeleton>();
  const lightPatterns: Set<IOwnedResource> = new Set<IOwnedResource>();
  group.traverse((object: THREE.Object3D<THREE.Object3DEventMap>): void => {
    const patternStore: ILightPatternStore | undefined = (
      object as THREE.Object3D & {
        [SCENE_LIGHT_PATTERNS_KEY]?: ILightPatternStore;
      }
    )[SCENE_LIGHT_PATTERNS_KEY];
    if (patternStore !== undefined)
      lightPatterns.add({
        dispose: (): void => {
          attachSceneLightPatterns(object, undefined);
          patternStore.dispose();
        },
      });
    // A skinned mesh's skeleton owns the bone texture the renderer uploads its
    // bone matrices into; it is retired with the subtree that bound it.
    if (isSkinnedMesh(object)) skeletons.add(object.skeleton);
    if (!isMesh(object)) return;
    const mesh: THREE.Mesh = object;
    geometries.add(mesh.geometry);
    const material: THREE.Material | THREE.Material[] = mesh.material;
    if (Array.isArray(material)) {
      for (let i: number = 0; i < material.length; ++i)
        materials.add(material[i]!);
    } else {
      materials.add(material);
    }
    if (mesh.customDepthMaterial !== undefined)
      materials.add(mesh.customDepthMaterial);
    if (mesh.customDistanceMaterial !== undefined)
      materials.add(mesh.customDistanceMaterial);
  });
  // Every blended caster of the process shares these.
  materials.delete(BLENDED_PROJECTIONS.depth);
  materials.delete(BLENDED_PROJECTIONS.distance);
  if (ownTextures)
    for (const material of materials)
      for (const value of Object.values(material))
        if (value?.isTexture === true) textures.add(value);
  return [
    ...geometries,
    ...materials,
    ...textures,
    ...skeletons,
    ...lightPatterns,
  ];
}
