import * as THREE from "three";

import type { AutoMovieRenderInspectionMaterial } from "../../scene/inspection/AutoMovieRenderInspectionMaterial";
import { applyFormationCycleMaterial } from "../formation-instancing/applyFormationCycleMaterial";
import { readBoundFormationCycle } from "../formation-instancing/readBoundFormationCycle";
import { matchInspectionIdentity } from "../inspection-identity/matchInspectionIdentity";
import { applyLeafFlutterMaterial } from "../leaf-flutter/applyLeafFlutterMaterial";
import { readBoundLeafFlutter } from "../leaf-flutter/readBoundLeafFlutter";
import { applyDualQuaternionSkinning } from "../skeletal-pose/applyDualQuaternionSkinning";
import { applyEightSlotSkinning } from "../skeletal-pose/applyEightSlotSkinning";
import { applySparseMorphMaterial } from "../skeletal-pose/applySparseMorphMaterial";
import { readDualQuaternionSkinning } from "../skeletal-pose/readDualQuaternionSkinning";
import { readEightSlotSkinning } from "../skeletal-pose/readEightSlotSkinning";
import { readSparseMorphMesh } from "../skeletal-pose/readSparseMorphMesh";
import type { IColorInspectionObjectsImplementationSwap } from "./IColorInspectionObjectsImplementationSwap";

/**
 * Shade each mesh a request colour pattern matches and return the call that
 * gives each mesh its own material back. The last matching entry wins. Beauty
 * uses an unlit colour; clay uses the colour lit as clay. Both preserve
 * skinning, morphing, formation cycles, dual-quaternion skin and leaves turning
 * in the wind. Other shades
 * encode quantities, so a colour match throws rather than hiding that data.
 */
export function colorInspectionObjects(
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
        typeof readBoundFormationCycle
      > = readBoundFormationCycle(mesh);
      if (cycle !== null)
        applyFormationCycleMaterial(
          material,
          cycle,
        );
      const leaves: ReturnType<typeof readBoundLeafFlutter> =
        readBoundLeafFlutter(mesh);
      if (leaves !== null) applyLeafFlutterMaterial(material, leaves);
      const dual: boolean = readDualQuaternionSkinning(mesh);
      if (readEightSlotSkinning(mesh)) applyEightSlotSkinning(material, dual);
      else if (dual) applyDualQuaternionSkinning(material);
      if (readSparseMorphMesh(mesh)) applySparseMorphMaterial(material);
      swaps.push({ mesh, prior: mesh.material });
      mesh.material = material;
    }
  } catch (error) {
    restore();
    throw error;
  }
  return restore;
}
