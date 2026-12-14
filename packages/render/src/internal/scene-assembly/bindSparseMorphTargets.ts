import type * as THREE from "three";

import { evaluateSparseMorphPosition } from "../skeletal-pose/evaluateSparseMorphPosition";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { readSparseMorphLayout } from "./readSparseMorphLayout";

/**
 * Bind a sparse GPU morph layout's `morphTargetDictionary` and
 * `morphTargetInfluences` onto a mesh, matching Three's `updateMorphTargets`
 * surface without allocating dense `morphAttributes`.
 *
 * Non-skinned meshes also receive a sparse `getVertexPosition` reader so CPU
 * vertex queries match the GPU shader; `PosedSkinnedMesh` already evaluates
 * sparse morphs inside `evaluateSkinPose` and keeps its stock prototype method.
 */
export function bindSparseMorphTargets(mesh: THREE.Mesh): void {
  const layout: ISparseMorphLayout | undefined = readSparseMorphLayout(
    mesh.geometry,
  );
  if (layout === undefined) return;
  const dictionary: Record<string, number> = {};
  for (let i: number = 0; i < layout.names.length; ++i)
    dictionary[layout.names[i]!] = i;
  mesh.morphTargetDictionary = dictionary;
  mesh.morphTargetInfluences = new Array<number>(layout.targetCount).fill(0);
  mesh.userData.automovieSparseMorph = true;
  if (!isAutoMovieSkinnedMesh(mesh)) {
    mesh.getVertexPosition = function getSparseMorphVertexPosition(
      index: number,
      target: THREE.Vector3,
    ): THREE.Vector3 {
      const position:
        | THREE.BufferAttribute
        | THREE.InterleavedBufferAttribute = this.geometry.attributes.position!;
      const activeLayout: ISparseMorphLayout | undefined =
        readSparseMorphLayout(this.geometry);
      if (
        activeLayout === undefined ||
        this.morphTargetInfluences === undefined
      )
        return target.fromBufferAttribute(position, index);
      return evaluateSparseMorphPosition(
        activeLayout,
        index,
        position.getX(index),
        position.getY(index),
        position.getZ(index),
        this.morphTargetInfluences,
        target,
      );
    };
  }
}
