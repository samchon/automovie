import type { IAutoMovieFilmView } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderModelObject } from "../../scene/mesh/IAutoMovieRenderModelObject";
import { applyMaterialCasting } from "../environment-lighting/applyMaterialCasting";
import { isMorphRegionMesh } from "../scene-assembly/isMorphRegionMesh";
import { isMaterial } from "../three-kinds/isMaterial";
import { isMesh } from "../three-kinds/isMesh";

/**
 * Apply an admitted shot's practical surface cues to built prop instances.
 *
 * Use the surfaces selected by the film reader. Resolve scene node ids to the distinct model objects
 * mounted for those placements, for example by keeping the results supplied
 * to buildScene. Resolve each model-scoped material id to a prepared,
 * geometry- compatible material for that node and part. The host can use
 * AutoMovieRenderMaterial.build with its existing texture resolver and
 * retains ownership of those materials and textures. An initial key can
 * select the part's original material by supplying that same reference.
 *
 * This updates only tracked parts. When reusing a mounted scene across shots,
 * restore its staged materials or author opening tracks for parts whose prior
 * shot changed their material.
 *
 * @throws {Error} A target has no distinct single-material mesh, or its
 *   selected variant is unavailable.
 */
export function applyPracticalSurfaceMaterials(
  view: Pick<IAutoMovieFilmView, "practicalSurfaces">,
  resolveNode: (node: string) => IAutoMovieRenderModelObject | undefined,
  resolveMaterial: (
    node: string,
    part: string,
    material: string,
  ) => THREE.Material | undefined,
): void {
  const assignments: Map<THREE.Mesh, THREE.Material> = new Map();
  for (const track of view.practicalSurfaces) {
    const target: THREE.Object3D | undefined = resolveNode(
      track.node,
    )?.parts.get(track.part);
    if (
      target === undefined ||
      !isMesh(target) ||
      !isMaterial(target.material) ||
      assignments.has(target)
    )
      throw new Error(
        `Practical surface "${track.node}" part "${track.part}" has no distinct single-material mesh`,
      );

    const selected: string = track.material;
    const material: THREE.Material | undefined = resolveMaterial(
      track.node,
      track.part,
      selected,
    );
    if (material === undefined)
      throw new Error(
        `Practical surface "${track.node}" part "${track.part}" has no prepared material "${selected}"`,
      );
    assignments.set(target, material);
  }

  // A skinned part's morph region pieces draw the same surface.
  for (const [target, material] of assignments)
    for (const drawn of [target, ...target.children.filter(isMorphRegionMesh)]) {
      drawn.material = material;
      applyMaterialCasting(drawn);
    }
}
