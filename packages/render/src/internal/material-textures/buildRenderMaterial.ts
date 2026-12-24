import { AutoMovieGeometryRenderMaterial } from "@automovie/geometry";
import type { IAutoMovieMaterial } from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderTextureResolver } from "../../scene/material/AutoMovieRenderTextureResolver";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { applySlopeVarianceShading } from "../surface-shaders/applySlopeVarianceShading";
import { constructOwnedSceneResources } from "../scene-assembly/constructOwnedSceneResources";
import type { IMaterialInput } from "./IMaterialInput";
import type { IMaterialInputContext } from "./IMaterialInputContext";
import { MATERIAL_INPUTS } from "./MATERIAL_INPUTS";
import { resolveMaterialTexture } from "./resolveMaterialTexture";

/**
 * Build one owned Three physical material for a canonical material record, by
 * writing each field it states as `MATERIAL_INPUTS` says.
 */
export function buildRenderMaterial(
  material: IAutoMovieMaterial,
  resolveTexture?: AutoMovieRenderTextureResolver,
): THREE.MeshPhysicalMaterial {
  return constructOwnedSceneResources(
    (
      own: <Resource extends IOwnedResource>(
        resource: Resource,
      ) => Resource,
    ): THREE.MeshPhysicalMaterial => {
      const target: THREE.MeshPhysicalMaterial = own(
        new THREE.MeshPhysicalMaterial(),
      );
      const context: IMaterialInputContext = {
        material,
        alphaMode: AutoMovieGeometryRenderMaterial.alphaMode(material),
        texture: (binding, colorSpace): THREE.Texture | null =>
          resolveMaterialTexture(binding, colorSpace, resolveTexture, target),
      };
      function write<Key extends keyof IAutoMovieMaterial>(key: Key): void {
        const input: IMaterialInput<IAutoMovieMaterial[Key]> =
          MATERIAL_INPUTS[key];
        const value: IAutoMovieMaterial[Key] = material[key];
        if (value !== undefined && value !== null)
          input.write?.(target, value, context);
      }
      for (const key of Object.keys(MATERIAL_INPUTS))
        write(key as keyof IAutoMovieMaterial);
      // The rows above put every normal in, whose lost slopes it counts.
      if (target.normalMap !== null) applySlopeVarianceShading(target);
      return target;
    },
  );
}
