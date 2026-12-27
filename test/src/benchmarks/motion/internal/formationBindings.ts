import type { IAutoMovieRenderFormationClip } from "@automovie/render";
import type * as THREE from "three";

import { digest } from "./digest.ts";

/** Keep occurrence order and sharing without comparing process-local Three UUIDs. */
export function formationBindings(meshes: readonly THREE.InstancedMesh[]) {
  const identities = new Map<object, number>();
  function identify(value: object): number {
    const prior = identities.get(value);
    if (prior !== undefined) return prior;
    const ordinal = identities.size;
    identities.set(value, ordinal);
    return ordinal;
  }
  const materials = new Map<THREE.Material, number>();
  const images = new Set<object>();
  const surfaces: unknown[] = [];
  function surface(material: THREE.Material): number {
    const prior = materials.get(material);
    if (prior !== undefined) return prior;
    const id = materials.size;
    materials.set(material, id);
    const maps: unknown[] = [];
    for (const [property, value] of Object.entries(material) as [string, unknown][]) {
      if (!isTexture(value)) continue;
      images.add(value.source);
      const image = value.source.data as {
        width?: number; height?: number; data?: ArrayBufferView; src?: string;
      } | null;
      maps.push([property, identify(value), identify(value.source), value.channel,
        value.colorSpace, value.wrapS, value.wrapT, value.flipY, value.matrix.elements,
        value.format, value.type, value.minFilter, value.magFilter, value.anisotropy,
        image?.width, image?.height, image?.src, image?.data && digest(image.data)]);
    }
    const paint = material as Partial<THREE.MeshPhysicalMaterial>;
    surfaces.push([
      material.type, material.name, material.side, material.transparent, material.opacity,
      material.alphaTest, material.depthWrite, material.depthTest, material.vertexColors,
      material.blending, paint.color?.toArray(), paint.emissive?.toArray(),
      paint.emissiveIntensity, paint.roughness, paint.metalness, paint.transmission,
      paint.ior, paint.clearcoat, paint.clearcoatRoughness, paint.normalScale?.toArray(), maps,
    ]);
    return id;
  }
  const tiers = meshes.map((mesh) => {
    const { geometry, material, instanceColor } = mesh;
    const clip: IAutoMovieRenderFormationClip | undefined = mesh.userData.automovieFormationClip;
    const bounds = geometry.boundingSphere;
    return [
      mesh.name, mesh.userData.automoviePrototype, mesh.userData.automovieSlots,
      mesh.matrixWorld.elements, mesh.visible, mesh.scale.toArray(),
      mesh.castShadow, mesh.receiveShadow, mesh.renderOrder, mesh.frustumCulled,
      mesh.customDepthMaterial && surface(mesh.customDepthMaterial),
      mesh.customDistanceMaterial && surface(mesh.customDistanceMaterial),
      geometry.drawRange, bounds && [bounds.center.toArray(), bounds.radius],
      mesh.morphTargetInfluences?.slice(),
      clip && [identify(clip), clip.names, clip.bones, clip.active.motion, clip.active.samples,
        clip.active.once, digest(clip.active.matrices), identify(clip.active.texture),
        clip.uniforms.automovieCycleAdvance.value, clip.uniforms.automovieCycleTurn.value],
      geometry.groups, (Array.isArray(material) ? material : [material]).map(surface),
      identify(mesh.instanceMatrix),
      instanceColor && [identify(instanceColor), digest(instanceColor.array)],
      Object.entries(geometry.attributes).map(([name, attribute]) =>
        [name, identify(attribute), attribute.itemSize, attribute.normalized, digest(attribute.array)]),
      geometry.index && digest(geometry.index.array),
    ];
  });
  return {
    bindingsHash: digest([tiers, surfaces]),
    materials: materials.size,
    images: images.size,
  };
}

function isTexture(value: unknown): value is THREE.Texture {
  return typeof value === "object" && value !== null && "isTexture" in value && value.isTexture === true;
}
