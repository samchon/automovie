import type * as THREE from "three";

import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isLine } from "../three-kinds/isLine";
import { isMesh } from "../three-kinds/isMesh";
import { isPoints } from "../three-kinds/isPoints";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import { PosedSkinnedMesh } from "./PosedSkinnedMesh";

/**
 * Apply a sampled node weights track in source channel order.
 *
 * A clip addresses a node, so each descendant geometry reads the
 * corresponding channels from the same vector. Regional draws keep
 * source indices in increasing order. Leave missing trailing channels
 * at their previous values and ignore extra samples on a shorter host.
 * Named expressions use applyExpressionMorphTargets separately.
 */
export function applyMorphWeights(
  object: THREE.Object3D,
  value: number[],
): void {
  object.traverse((child: THREE.Object3D): void => {
    if (!isMesh(child) && !isLine(child) && !isPoints(child)) return;
    const influences: number[] | undefined = child.morphTargetInfluences;
    if (influences === undefined) return;
    const sources: readonly number[] | undefined =
      child.geometry.userData.automovieSourceTargets;
    const count: number = Math.min(influences.length, value.length);
    let changed: boolean = false;
    for (let i: number = 0; i < count; ++i) {
      const source: number = sources?.[i] ?? i;
      if (source >= value.length) break;
      const weight: number = value[source]!;
      changed ||= influences[i] !== weight;
      influences[i] = weight;
    }
    if (!changed) return;
    if (isAutoMovieSkinnedMesh(child)) child.invalidatePose();
    else if (isSkinnedMesh(child)) PosedSkinnedMesh.clearBounds(child);
  });
}
