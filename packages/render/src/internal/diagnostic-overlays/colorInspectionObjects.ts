import type * as THREE from "three";

import type { AutoMovieRenderInspectionMaterial } from "../../scene/inspection/AutoMovieRenderInspectionMaterial";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { matchInspectionIdentity } from "../inspection-identity/matchInspectionIdentity";
import { findRenderPass } from "../render-passes/findRenderPass";
import { listRenderPasses } from "../render-passes/listRenderPasses";
import { installVertexDeformations } from "../vertex-deformation/installVertexDeformations";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import type { IColorInspectionObjectsImplementationSwap } from "./IColorInspectionObjectsImplementationSwap";

/**
 * Shade each mesh a request colour pattern matches and return the call that
 * gives each mesh its own material back. The last matching entry wins. The
 * pass makes the material and the mesh keeps its bound vertex deformations. A
 * pass whose colours encode a quantity makes none, so a colour match throws
 * rather than hiding that data.
 */
export function colorInspectionObjects(
  props: AutoMovieRenderInspectionMaterial.IColorObjectsProps,
): () => void {
  const recolor: IAutoMovieRenderPass["recolor"] = findRenderPass(
    props.shade,
    props.passes,
  ).recolor;
  const swaps: IColorInspectionObjectsImplementationSwap[] = [];
  const made: THREE.Material[] = [];
  function restore(): void {
    for (const { mesh, prior } of swaps.reverse()) mesh.material = prior;
    for (const material of made) material.dispose();
  }
  try {
    for (const { path, identity, mesh } of props.meshes) {
      let hex: number | null = null;
      for (const entry of props.color)
        if (matchInspectionIdentity(path, identity ?? path, entry.pattern))
          hex = entry.color;
      if (hex === null) continue;
      if (recolor === undefined)
        throw new Error(
          `Inspection colour for "${path}" applies under ${listRenderPasses(
            props.passes,
          )
            .filter(
              (pass: IAutoMovieRenderPass): boolean =>
                pass.recolor !== undefined,
            )
            .map((pass: IAutoMovieRenderPass): string => pass.id)
            .join(", ")}, not ${props.shade}`,
        );
      const material: THREE.Material = recolor(hex);
      made.push(material);
      installVertexDeformations(material, readVertexDeformations(mesh));
      swaps.push({ mesh, prior: mesh.material });
      mesh.material = material;
    }
  } catch (error) {
    restore();
    throw error;
  }
  return restore;
}
