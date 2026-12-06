import type * as THREE from "three";

import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isLine } from "../three-kinds/isLine";
import { isMesh } from "../three-kinds/isMesh";
import { isPoints } from "../three-kinds/isPoints";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";

/**
 * Write a sampled `weights` vector onto every morphable mesh under `object`.
 *
 * The fourth node path was the last one this helper dropped in silence (#1357):
 * the artifact gate accepts a `weights` track, `resolveFrame` interpolates it
 * into its `weights` output, and the render left the mesh at whatever it
 * already had, so a committed clip that morphs a prop validated clean and
 * changed nothing on screen. Same class as `scale` before #1049.
 *
 * The vector is INDEXED, not named: entry `i` drives morph target `i`, the glTF
 * order the mesh was built or imported with. That is the only convention
 * available here, because a track addresses a node rather than a channel name,
 * and it is deliberately different from applyExpression, which drives
 * semantic ARKit/preset channels BY NAME on an expression sink.
 *
 * A mesh with no morph targets is skipped, and a vector longer than a mesh's
 * influence array writes the entries that exist: a clip authored against one
 * model must not throw when a host swaps in another, the same tolerance the
 * unresolved-node case above already has.
 */
export function applyMorphWeights(
  object: THREE.Object3D,
  value: number[],
): void {
  object.traverse((child: THREE.Object3D): void => {
    const influences: number[] | undefined =
      isMesh(child) || isLine(child) || isPoints(child)
        ? child.morphTargetInfluences
        : undefined;
    if (influences === undefined) return;
    const count: number = Math.min(influences.length, value.length);
    let changed: boolean = false;
    for (let i: number = 0; i < count; ++i) {
      changed ||= influences[i] !== value[i];
      influences[i] = value[i]!;
    }
    if (!changed) return;
    if (isAutoMovieSkinnedMesh(child))
      child.invalidatePose();
    else if (isSkinnedMesh(child))
      PosedSkinnedMesh.clearBounds(child);
  });
}
