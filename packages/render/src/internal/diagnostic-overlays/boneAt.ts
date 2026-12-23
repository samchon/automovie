import * as THREE from "three";

import type { IAutoMovieRenderPickDescriber } from "../../scene/inspection/IAutoMovieRenderPickDescriber";
import type { VisitSkinInfluences } from "../skeletal-pose/VisitSkinInfluences";
import { prepareSkinInfluenceVisit } from "../skeletal-pose/prepareSkinInfluenceVisit";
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
  const visit: VisitSkinInfluences | undefined = prepareSkinInfluenceVisit(
    mesh.geometry,
  );
  if (visit === undefined) return null;
  const blend: Map<number, number> = new Map<number, number>();
  let terms: number = 0;
  function accumulate(shares: readonly number[]): number | null {
    blend.clear();
    terms = 0;
    for (const [k, vertex] of vertices.entries())
      visit!(vertex, (bone: number, share: number): void => {
        const weight: number = share * shares[k]!;
        if (weight === 0) return;
        ++terms;
        blend.set(bone, (blend.get(bone) ?? 0) + weight);
      });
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
    // Include the rounding of one multiply-add for each influence.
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
      const margin: number = 2 * (delta + 2 * terms * Number.EPSILON);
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
