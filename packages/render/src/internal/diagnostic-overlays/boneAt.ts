import type { IAutoMovieInspectionPickHit } from "@automovie/interface";
import * as THREE from "three";

import type { IInspectionSurface } from "../collision-inspection/IInspectionSurface";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import { inspectionBarycentric } from "./inspectionBarycentric";

/**
 * The dominant bone at a hit on a skinned mesh, or null for a mesh without a
 * skin.
 */
export function boneAt(
  surface: IInspectionSurface,
  triangle: number,
  point: THREE.Vector3,
): IAutoMovieInspectionPickHit.IBone | null {
  const mesh: THREE.Mesh = surface.object;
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
  const corners: number[] = inspectionBarycentric(
    surface.positions,
    triangle,
    point,
  );
  const blend: Map<number, number> = new Map<number, number>();
  for (let k: number = 0; k < 3; ++k) {
    const vertex: number = surface.vertices[triangle * 3 + k]!;
    for (let j: number = 0; j < weights.itemSize; ++j) {
      const weight: number = weights.getComponent(vertex, j) * corners[k]!;
      if (weight === 0) continue;
      const bone: number = indices.getComponent(vertex, j);
      blend.set(bone, (blend.get(bone) ?? 0) + weight);
    }
    if (indices1 !== undefined && weights1 !== undefined)
      for (let j: number = 0; j < weights1.itemSize; ++j) {
        const weight: number = weights1.getComponent(vertex, j) * corners[k]!;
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
  if (best === null) return null;
  return {
    name: mesh.skeleton.bones[best]?.name ?? String(best),
    weight: blend.get(best)!,
  };
}
