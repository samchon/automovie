import type * as THREE from "three";

import type { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import type { VisitSkinInfluences } from "../skeletal-pose/VisitSkinInfluences";
import { prepareSkinInfluenceVisit } from "../skeletal-pose/prepareSkinInfluenceVisit";

/**
 * Name the joint with the largest weight of each vertex, from the drawn skin
 * buffers.
 */
export function dominantJoints(
  mesh: PosedSkinnedMesh,
): ((vertex: number) => string | undefined) | undefined {
  const visit: VisitSkinInfluences | undefined = prepareSkinInfluenceVisit(
    mesh.geometry,
  );
  const bones: THREE.Bone[] | undefined = mesh.skeleton?.bones;
  if (visit === undefined || bones === undefined) return undefined;
  return (vertex: number): string | undefined => {
    let best: number = -1;
    let largest: number = -Infinity;
    visit(vertex, (joint: number, weight: number): void => {
      if (weight <= largest) return;
      largest = weight;
      best = joint;
    });
    const name: string | undefined = bones[best]?.name;
    return name === undefined || name === "" ? undefined : name;
  };
}
