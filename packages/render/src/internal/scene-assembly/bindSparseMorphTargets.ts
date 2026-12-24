import * as THREE from "three";

import { evaluateSparseMorphPosition } from "../skeletal-pose/evaluateSparseMorphPosition";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import type { ISparseMorphLayout } from "./ISparseMorphLayout";
import { readSparseMorphLayout } from "./readSparseMorphLayout";

/**
 * Bind a sparse GPU morph layout's `morphTargetDictionary` and
 * `morphTargetInfluences` onto a mesh, matching Three's `updateMorphTargets`
 * surface without allocating dense `morphAttributes`.
 *
 * Non-skinned meshes also receive a sparse `getVertexPosition` reader and a
 * `clone` wrapper so both direct `mesh.clone()` and parent `Object3D.clone(true)`
 * preserve CPU sparse morph evaluation and live influences; `PosedSkinnedMesh`
 * already evaluates sparse morphs inside `evaluateSkinPose` and keeps its stock
 * prototype methods.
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
    mesh.getVertexPosition = getSparseMorphVertexPosition;
    mesh.clone = cloneSparseMorphMesh;
  }
}

function getSparseMorphVertexPosition(
  this: THREE.Mesh,
  index: number,
  target: THREE.Vector3,
): THREE.Vector3 {
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    this.geometry.attributes.position!;
  const activeLayout: ISparseMorphLayout | undefined = readSparseMorphLayout(
    this.geometry,
  );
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
}

function cloneSparseMorphMesh<T extends THREE.Mesh>(
  this: T,
  recursive?: boolean,
): T {
  const cloned: T = THREE.Mesh.prototype.clone.call(this, recursive) as T;
  bindSparseMorphTargets(cloned);
  bindVertexDeformations(cloned, readVertexDeformations(this));
  if (this.morphTargetInfluences !== undefined)
    cloned.morphTargetInfluences = this.morphTargetInfluences.slice();
  return cloned;
}
