import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";
import type * as THREE from "three";

import { isMesh } from "../three-kinds/isMesh";
import { invalidateSkinnedPose } from "./invalidateSkinnedPose";
import { morphTargetDriversOf } from "./morphTargetDriversOf";

/**
 * Weigh the morph targets below a root by their names.
 *
 * A target without a weight goes to rest. A target with a driver is left to the
 * pose that drives it.
 */
export function applyTargetWeights(
  root: THREE.Object3D,
  weights: ReadonlyMap<string, number>,
): void {
  root.traverse((object: THREE.Object3D): void => {
    if (!isMesh(object)) return;
    const { morphTargetDictionary: names, morphTargetInfluences: influences } = object;
    if (names === undefined || influences === undefined) return;
    const driven: Set<string> = new Set(
      (morphTargetDriversOf(object) ?? []).map((
        { name }: Pick<IAutoMovieMeshMorphTarget, "name" | "driver">,
      ): string => name),
    );
    for (const [name, index] of Object.entries(names))
      if (!driven.has(name)) influences[index] = weights.get(name) ?? 0;
  });
  // Morphs precede skinning, so the bounds of a skin follow them.
  invalidateSkinnedPose(root);
}
