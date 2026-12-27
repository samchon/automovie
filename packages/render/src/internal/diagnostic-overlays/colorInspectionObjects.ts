import type * as THREE from "three";

import type { AutoMovieRenderInspectionMaterial } from "../../scene/inspection/AutoMovieRenderInspectionMaterial";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { clearDrawFaults } from "../draw-faults/clearDrawFaults";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { prepareInspectionPatterns } from "../inspection-identity/prepareInspectionPatterns";
import { findRenderPass } from "../render-passes/findRenderPass";
import { listRenderPasses } from "../render-passes/listRenderPasses";
import { installVertexDeformations } from "../vertex-deformation/installVertexDeformations";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import type { IColorInspectionObjectsImplementationSwap } from "./IColorInspectionObjectsImplementationSwap";

/**
 * Shade each mesh a request colour pattern matches and return the call that
 * gives each mesh its own material back. The last matching entry wins. The
 * pass makes the material and the mesh keeps its bound vertex deformations. A
 * pass whose colours encode a quantity makes none, so a mesh that would take a
 * colour keeps that data and carries a fault until the call.
 */
export function colorInspectionObjects(
  props: AutoMovieRenderInspectionMaterial.IColorObjectsProps,
): () => void {
  const recolor: IAutoMovieRenderPass["recolor"] = findRenderPass(
    props.shade,
    props.passes,
  ).recolor;
  const colours: {
    readonly matches: ReturnType<typeof prepareInspectionPatterns>;
    readonly color: number;
  }[] = props.color.map(({ pattern, color }) => ({
    matches: prepareInspectionPatterns([pattern]),
    color,
  }));
  const swaps: IColorInspectionObjectsImplementationSwap[] = [];
  const made: THREE.Material[] = [];
  const named: THREE.Mesh[] = [];
  function restore(): void {
    for (const { mesh, prior } of swaps.reverse()) mesh.material = prior;
    for (const material of made) material.dispose();
    for (const mesh of named) clearDrawFaults(mesh, "colour-not-applied");
  }
  try {
    for (const { path, identity, mesh } of props.meshes) {
      let hex: number | null = null;
      for (const { matches, color } of colours)
        if (matches(path, identity)) hex = color;
      if (hex === null) continue;
      if (recolor === undefined) {
        named.push(mesh);
        setDrawFault(mesh, {
          code: "colour-not-applied",
          message: `Inspection colour for "${path}" applies under ${listRenderPasses(props.passes)
            .filter((pass: IAutoMovieRenderPass): boolean => pass.recolor !== undefined)
            .map((pass: IAutoMovieRenderPass): string => pass.id)
            .join(", ")}, not ${props.shade}`,
        });
        continue;
      }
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
