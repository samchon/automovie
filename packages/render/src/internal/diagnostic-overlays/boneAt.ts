import * as THREE from "three";

import type { IAutoMovieRenderPickDescriber } from "../../scene/inspection/IAutoMovieRenderPickDescriber";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { IPickedBone } from "./IPickedBone";
import { inspectionBarycentric } from "./inspectionBarycentric";

/**
 * The bone with the largest skin weight at a hit, or null for a mesh without a
 * skin.
 *
 * The weights of the triangle's corners are blended by the barycentric
 * coordinates of the hit, and the lower bone index wins a tie.
 */
export function boneAt(
  hit: IAutoMovieRenderPickDescriber.IHit,
): IPickedBone | null {
  const { object: mesh, vertices, corners, barycentric }: typeof hit = hit;
  if (!isSkinnedMesh(mesh)) return null;
  const indices: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    mesh.geometry.getAttribute("skinIndex");
  const weights: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    mesh.geometry.getAttribute("skinWeight");
  const indices1:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = mesh.geometry.getAttribute("skinIndex1");
  const weights1:
    | THREE.BufferAttribute
    | THREE.InterleavedBufferAttribute
    | undefined = mesh.geometry.getAttribute("skinWeight1");
  const blend: Map<number, number> = new Map<number, number>();
  function accumulate(shares: readonly number[]): number | null {
    blend.clear();
    for (const [k, vertex] of vertices.entries()) {
      for (let j: number = 0; j < weights.itemSize; ++j) {
        const weight: number = weights.getComponent(vertex, j) * shares[k]!;
        if (weight === 0) continue;
        const bone: number = indices.getComponent(vertex, j);
        blend.set(bone, (blend.get(bone) ?? 0) + weight);
      }
      if (indices1 !== undefined && weights1 !== undefined)
        for (let j: number = 0; j < weights1.itemSize; ++j) {
          const weight: number = weights1.getComponent(vertex, j) * shares[k]!;
          if (weight === 0) continue;
          const bone: number = indices1.getComponent(vertex, j);
          blend.set(bone, (blend.get(bone) ?? 0) + weight);
        }
    }
    let best: number | null = null;
    for (const [bone, weight] of blend)
      if (
        best === null ||
        weight > blend.get(best)! ||
        (weight === blend.get(best)! && bone < best)
      )
        best = bone;
    return best;
  }

  let best: number | null = accumulate(barycentric);
  if (best === null) return null;
  if (blend.size > 1) {
    // Each normalized joint weight is at most one. Changing the three
    // corner weights moves each score by at most their L1 difference.
    // Include rounding of three banks of up to eight multiply-adds.
    const { x, y, z }: typeof hit.point = hit.point;
    const projected: number[] = inspectionBarycentric(
      corners,
      0,
      new THREE.Vector3(x, y, z),
    );
    const delta: number =
      Math.abs(projected[0]! - barycentric[0]) +
      Math.abs(projected[1]! - barycentric[1]) +
      Math.abs(projected[2]! - barycentric[2]);
    if (delta > 0) {
      const margin: number = 2 * (delta + 3 * 8 * 2 * Number.EPSILON);
      for (const [bone, weight] of blend)
        if (bone !== best && blend.get(best)! - weight <= margin) {
          best = accumulate(projected);
          if (best === null) return null;
          break;
        }
    }
  }
  return {
    // An unnamed bone has only its number.
    name: mesh.skeleton.bones[best]?.name || String(best),
    weight: blend.get(best)!,
  };
}
