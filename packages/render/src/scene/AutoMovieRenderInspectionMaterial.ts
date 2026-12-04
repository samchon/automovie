import type {
  AutoMovieInspectionShade,
  IAutoMovieInspectionColorAssignment,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderDualQuaternionSkinning } from "./AutoMovieRenderDualQuaternionSkinning";
import { AutoMovieRenderFormationCycle } from "./AutoMovieRenderFormationCycle";
import { matchInspectionIdentity } from "../internal/inspection-identity/matchInspectionIdentity";

/** Public operations for Auto Movie Render Inspection Material. */
export namespace AutoMovieRenderInspectionMaterial {
  /** Named input contract for colouring selected inspection meshes. */
  /** One drawn mesh and its inspection path. */
  export interface IColorObjectsMesh {
    /** Mesh to recolour. */
    mesh: THREE.Mesh;
    /** Path matched by request colour patterns. */
    path: string;
    /**
     * The mesh's stable identity path, which colour patterns also match: its
     * path read with the model and part ids that display names replaced. Absent
     * when it equals `path`.
     */
    identity?: string;
  }
  /** Request colour assignments and their drawn meshes. */
  export interface IColorObjectsProps {
    /** Drawn meshes and their inspection paths. */
    meshes: readonly IColorObjectsMesh[];
    /** Shade currently used to draw the picture. */
    shade: AutoMovieInspectionShade;
    /** Request colour assignments, last matching entry taking precedence. */
    color: readonly IAutoMovieInspectionColorAssignment[];
  }
  /**
   * Shade each mesh a request colour pattern matches and return the call that
   * gives each mesh its own material back. The last matching entry wins. Beauty
   * uses an unlit colour; clay uses the colour lit as clay. Both preserve
   * skinning, morphing, formation cycles and dual-quaternion skin. Other shades
   * encode quantities, so a colour match throws rather than hiding that data.
   */
  export function colorObjects(
    props: AutoMovieRenderInspectionMaterial.IColorObjectsProps,
  ): () => void {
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
        if (props.shade !== "beauty" && props.shade !== "clay")
          throw new Error(
            `Inspection colour for "${path}" applies under the beauty and clay shades, not ${props.shade}`,
          );
        const material: THREE.Material =
          props.shade === "clay"
            ? new THREE.MeshLambertMaterial({
                color: hex,
                side: THREE.DoubleSide,
                fog: false,
              })
            : new THREE.MeshBasicMaterial({
                color: hex,
                side: THREE.DoubleSide,
                fog: false,
                toneMapped: false,
              });
        made.push(material);
        const cycle: ReturnType<
          typeof AutoMovieRenderFormationCycle.formationCycleOf
        > = AutoMovieRenderFormationCycle.formationCycleOf(mesh);
        if (cycle !== null)
          AutoMovieRenderFormationCycle.applyFormationCycleMaterial(
            material,
            cycle,
          );
        if (AutoMovieRenderDualQuaternionSkinning.of(mesh))
          AutoMovieRenderDualQuaternionSkinning.apply(material);
        swaps.push({ mesh, prior: mesh.material });
        mesh.material = material;
      }
    } catch (error) {
      restore();
      throw error;
    }
    return restore;
  }
}

interface IColorInspectionObjectsImplementationSwap {
  mesh: THREE.Mesh;
  prior: THREE.Material | THREE.Material[];
}
