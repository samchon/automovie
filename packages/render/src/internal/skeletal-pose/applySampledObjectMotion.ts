import type { IAutoMovieSampledChannel } from "@automovie/interface";
import type * as THREE from "three";

import { applyMorphWeights } from "./applyMorphWeights";

/**
 * Write an already-authoritative sample table to borrowed Three scene objects.
 *
 * Transforms use engine vector/quaternion order and write parent-local fields;
 * the caller supplies samples in that frame, with no world-to-local conversion
 * here. Morph weights address each descendant mesh's glTF index order, stop at
 * its influence count and preserve omitted entries. Missing objects and
 * non-node channels are skipped. The current four-path switch does not assert
 * exhaustiveness for future unions.
 */
export function applySampledObjectMotion(
  sampled: readonly (IAutoMovieSampledChannel | undefined)[],
  resolve: (node: string) => THREE.Object3D | undefined,
): void {
  for (const entry of sampled) {
    if (entry === undefined) continue;
    const { channel, value }: IAutoMovieSampledChannel = entry;
    if (channel.kind !== "node") continue;
    const object: THREE.Object3D | undefined = resolve(channel.node);
    if (object === undefined) continue;
    switch (channel.path) {
      case "translation":
        object.position.set(value[0]!, value[1]!, value[2]!);
        if (!object.matrixAutoUpdate) object.updateMatrix();
        break;
      case "rotation":
        object.quaternion.set(value[0]!, value[1]!, value[2]!, value[3]!);
        if (!object.matrixAutoUpdate) object.updateMatrix();
        break;
      // scale is a first-class engine channel (sampleClip validates width 3,
      // resolveFrame composes it into node matrices). Dropping it rendered
      // scaling props rigid while every engine consumer saw them grow (#1049)
      case "scale":
        object.scale.set(value[0]!, value[1]!, value[2]!);
        if (!object.matrixAutoUpdate) object.updateMatrix();
        break;
      case "weights":
        applyMorphWeights(object, value);
        break;
    }
  }
}
