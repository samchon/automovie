import * as THREE from "three";

import { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";

/**
 * Name the joint with the largest weight of each vertex, from the drawn skin
 * buffers.
 */
export function dominantJoints(
  mesh: PosedSkinnedMesh,
): ((vertex: number) => string | undefined) | undefined {
  const indices:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = mesh.geometry.getAttribute("skinIndex");
  const weights:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = mesh.geometry.getAttribute("skinWeight");
  const bones: THREE.Bone[] | undefined = mesh.skeleton?.bones;
  if (indices === undefined || weights === undefined || bones === undefined)
    return undefined;
  return (vertex: number): string | undefined => {
    let best: number = -1;
    let weight: number = -Infinity;
    for (let k: number = 0; k < weights.itemSize; ++k) {
      const w: number = weights.getComponent(vertex, k);
      if (w > weight) {
        weight = w;
        best = indices.getComponent(vertex, k);
      }
    }
    const name: string | undefined = bones[best]?.name;
    return name === undefined || name === "" ? undefined : name;
  };
}
