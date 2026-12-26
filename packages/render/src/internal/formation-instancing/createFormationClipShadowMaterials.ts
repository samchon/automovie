import * as THREE from "three";

import type { AutoMovieRenderFormationClip } from "../../scene/formation/AutoMovieRenderFormationClip";
import type { IAutoMovieRenderFormationClip } from "../../scene/formation/IAutoMovieRenderFormationClip";
import type { IOwnedResource } from "../scene-assembly/IOwnedResource";
import { constructOwnedSceneResources } from "../scene-assembly/constructOwnedSceneResources";
import { reportSceneRetirement } from "../scene-assembly/reportSceneRetirement";
import { followShadowPalette } from "./followShadowPalette";
import { readFormationClipDeformation } from "./readFormationClipDeformation";

/**
 * Create this cycle tier's owned shadow projections and palette selector.
 *
 * Both projections read the uniform cells and instance attributes that beauty
 * reads. Palette materials whose shadows look the same share one shadow
 * program, each other material has its own, and a temporary structural
 * override adds none to the tier's program cache.
 *
 * @param cycle The tier's resolved cycle.
 * @param palette The beauty materials of the tier's geometry groups.
 * @returns The depth and distance projections, the per-draw palette selector
 *   and their release.
 */
export function createFormationClipShadowMaterials(
  cycle: IAutoMovieRenderFormationClip,
  palette: readonly THREE.Material[],
): AutoMovieRenderFormationClip.IShadowMaterials {
  return constructOwnedSceneResources(
    (
      own: <Resource extends IOwnedResource>(
        resource: Resource,
      ) => Resource,
    ): {
      depth: THREE.MeshDepthMaterial;
      distance: THREE.MeshDistanceMaterial;
      beforeDraw: (
        material: THREE.Material,
        paletteMaterial: THREE.Material,
      ) => void;
      dispose: () => void;
    } => {
      const depth: THREE.MeshDepthMaterial = own(new THREE.MeshDepthMaterial());
      const distance: THREE.MeshDistanceMaterial = own(
        new THREE.MeshDistanceMaterial(),
      );
      readFormationClipDeformation(cycle).install(depth);
      readFormationClipDeformation(cycle).install(distance);
      // Local ordinals let another LOD reuse the same shader program while its
      // distinct material object still owns its own table and uniform uploads.
      const identities: Map<
        THREE.Material<THREE.MaterialEventMap>,
        number
      > = new Map(
        [...new Set(palette)].map(
          (
            material: THREE.Material<THREE.MaterialEventMap>,
            index: number,
          ): readonly [THREE.Material<THREE.MaterialEventMap>, number] =>
            [material, index] as const,
        ),
      );
      const projections: ReadonlyMap<
        THREE.Material,
        (paletteMaterial: THREE.Material) => void
      > = new Map(
        [depth, distance].map((projection) => [
          projection,
          followShadowPalette(projection, identities),
        ]),
      );
      return {
        depth,
        distance,
        beforeDraw: (
          material: THREE.Material,
          paletteMaterial: THREE.Material,
        ): void => projections.get(material)!(paletteMaterial),
        dispose: (): void => {
          reportSceneRetirement([
            (): void => depth.dispose(),
            (): void => distance.dispose(),
          ]);
        },
      };
    },
  );
}
