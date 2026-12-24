import * as THREE from "three";

import { AutoMovieRenderInspectionEffect } from "../../../scene/inspection/AutoMovieRenderInspectionEffect";
import { isDrawn } from "../../three-kinds/isDrawn";

/**
 * Remember a scene, and return the call that tells which bits of
 * `AutoMovieRenderInspectionEffect` describe how it differs since.
 *
 * It compares facts and not declarations: world matrices, visibility and
 * layers, geometries and their clipping planes, materials with the backdrop,
 * the fog and the image lighting, and which objects exist.
 */
export function observeSceneChange(scene: THREE.Scene): () => number {
  const before: Map<string, IObject> = read(scene);
  return (): number => {
    const after: Map<string, IObject> = read(scene);
    let bits: number = 0;
    for (const id of after.keys())
      if (!before.has(id)) bits |= AutoMovieRenderInspectionEffect.ADDED;
    for (const [id, was] of before) {
      const now: IObject | undefined = after.get(id);
      if (now === undefined) {
        bits |= AutoMovieRenderInspectionEffect.VISIBILITY;
        continue;
      }
      if (now.transform !== was.transform)
        bits |= AutoMovieRenderInspectionEffect.TRANSFORM;
      if (now.visibility !== was.visibility)
        bits |= AutoMovieRenderInspectionEffect.VISIBILITY;
      if (now.geometry !== was.geometry)
        bits |= AutoMovieRenderInspectionEffect.GEOMETRY;
      if (now.material !== was.material)
        bits |= AutoMovieRenderInspectionEffect.MATERIAL;
    }
    return bits;
  };
}

/** Each object of the scene by its identity, as comparable texts. */
function read(scene: THREE.Scene): Map<string, IObject> {
  scene.updateMatrixWorld();
  const objects: Map<string, IObject> = new Map();
  scene.traverse((object: THREE.Object3D): void => {
    const materials: THREE.Material[] = isDrawn(object)
      ? [object.material].flat()
      : [];
    objects.set(object.uuid, {
      transform: object.matrixWorld.elements.join(),
      visibility: `${object.visible} ${object.layers.mask}`,
      geometry: [
        isDrawn(object) ? object.geometry.uuid : "",
        // A pass with a material of its own keeps no clipping plane of the old one, so only the planes are compared.
        ...materials.map((material: THREE.Material): string =>
          (material.clippingPlanes ?? [])
            .map(({ normal, constant }: THREE.Plane): string =>
              [...normal.toArray(), constant].join(),
            )
            .join(";"),
        ),
      ].join(" "),
      material:
        object === scene
          ? [scene.background, scene.fog, scene.environment]
              .map(identify)
              .join(" ")
          : materials.map(({ uuid }: THREE.Material): string => uuid).join(" "),
    });
  });
  return objects;
}

/** The identity of a backdrop, a fog or an environment. */
function identify(value: THREE.Scene["background"] | THREE.Scene["fog"]): string {
  if (value === null) return "none";
  if (value instanceof THREE.Texture) return value.uuid;
  if (value instanceof THREE.Color) return value.getHexString();
  return `${value.name} ${value.color.getHexString()}`;
}

/** One object's comparable state. */
interface IObject {
  readonly transform: string;
  readonly visibility: string;
  readonly geometry: string;
  readonly material: string;
}
