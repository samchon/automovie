import type * as THREE from "three";

import type { ISparseMorphLayout } from "../scene-assembly/ISparseMorphLayout";
import { bindSparseMorphTargets } from "../scene-assembly/bindSparseMorphTargets";
import type { IVertexDeformation } from "../vertex-deformation/IVertexDeformation";
import { bindVertexDeformations } from "../vertex-deformation/bindVertexDeformations";
import { castVertexDeformations } from "../vertex-deformation/castVertexDeformations";
import { readVertexDeformations } from "../vertex-deformation/readVertexDeformations";
import { FOLLOWED_MORPH_WEIGHTS } from "./FOLLOWED_MORPH_WEIGHTS";
import type { IFollowedMorphWeight } from "./IFollowedMorphWeight";
import { SPARSE_MORPH_DEFORMATION } from "./SPARSE_MORPH_DEFORMATION";
import { morphTargetDriversOf } from "./morphTargetDriversOf";

/**
 * Give a drawn piece a weight for each target that its new layout added.
 *
 * The weights go on the end of the piece's list, which stays the same array,
 * because writers prepared before the edit hold it. A writer of driven weights
 * also holds the pieces that carried the target then, so the joined piece
 * follows one of them instead.
 *
 * @param layout The piece's layout, whose first names are the ones it had.
 * @param meshes Every piece of the part.
 * @param order The names of the part's targets in source order.
 */
export function joinPieceMorph(
  mesh: THREE.Mesh,
  layout: ISparseMorphLayout,
  meshes: readonly THREE.Mesh[],
  order: readonly string[],
  orderIndex?: ReadonlyMap<string, number>,
): void {
  const had: number = mesh.morphTargetInfluences?.length ?? 0;
  if (had === layout.targetCount) return;
  const sources: readonly number[] =
    (mesh.geometry.userData.automovieSourceTargets as
      | readonly number[]
      | undefined) ??
    Array.from({ length: had }, (_: unknown, i: number): number => i);
  const added: readonly string[] = layout.names.slice(had);
  let targetOrder: ReadonlyMap<string, number> | undefined = orderIndex;
  if (targetOrder === undefined) {
    const built: Map<string, number> = new Map();
    for (let i: number = 0; i < order.length; ++i) {
      const name: string = order[i]!;
      if (!built.has(name)) built.set(name, i);
    }
    targetOrder = built;
  }
  mesh.geometry.userData.automovieSourceTargets = [
    ...sources,
    ...added.map((name: string): number => targetOrder!.get(name) ?? -1),
  ];
  if (mesh.morphTargetInfluences === undefined) {
    bindSparseMorphTargets(mesh);
    placeByMorph(mesh);
  } else
    for (const name of added) {
      mesh.morphTargetDictionary![name] = mesh.morphTargetInfluences.length;
      mesh.morphTargetInfluences.push(0);
    }

  const weights: number[] = mesh.morphTargetInfluences!;
  const driven: Set<string> = new Set();
  for (const piece of meshes) {
    for (const driver of morphTargetDriversOf(piece) ?? [])
      driven.add(driver.name);
  }
  const followed: IFollowedMorphWeight[] = [
    ...(FOLLOWED_MORPH_WEIGHTS.get(mesh) ?? []),
  ];
  // Resolve the first non-following carrier for each added target in one pass
  // per candidate piece, indexing each piece's followed slots once.
  const carrierByName: Map<string, THREE.Mesh> = new Map();
  const remaining: Set<string> = new Set(added);
  for (const piece of meshes) {
    if (remaining.size === 0) break;
    if (piece === mesh) continue;
    const dictionary: Record<string, number> | undefined =
      piece.morphTargetDictionary;
    if (dictionary === undefined) continue;
    const pieceFollowed: readonly IFollowedMorphWeight[] | undefined =
      FOLLOWED_MORPH_WEIGHTS.get(piece);
    let followedSlots: Set<number> | undefined;
    if (pieceFollowed !== undefined && pieceFollowed.length > 0) {
      followedSlots = new Set();
      for (const follow of pieceFollowed) followedSlots.add(follow.to);
    }
    for (const name of remaining) {
      const at: number | undefined = dictionary[name];
      if (at === undefined) continue;
      if (followedSlots?.has(at) === true) continue;
      carrierByName.set(name, piece);
      remaining.delete(name);
    }
  }
  added.forEach((name: string, i: number): void => {
    const carrier: THREE.Mesh | undefined = carrierByName.get(name);
    if (carrier === undefined) return;
    const from: number[] = carrier.morphTargetInfluences!;
    const at: number = carrier.morphTargetDictionary![name]!;
    weights[had + i] = from[at]!;
    if (driven.has(name)) followed.push({ from, at, to: had + i });
  });
  if (followed.length !== 0) FOLLOWED_MORPH_WEIGHTS.set(mesh, followed);
}

/**
 * Place a mesh by its morph targets first, in its shadows too. The part's
 * material already does so for the pieces that carried targets.
 */
function placeByMorph(mesh: THREE.Mesh): void {
  const deformations: readonly IVertexDeformation[] = [
    SPARSE_MORPH_DEFORMATION,
    ...readVertexDeformations(mesh),
  ];
  bindVertexDeformations(mesh, deformations);
  const depth: THREE.Material | undefined = mesh.customDepthMaterial;
  const distance: THREE.Material | undefined = mesh.customDistanceMaterial;
  if (depth === undefined || distance === undefined) {
    castVertexDeformations(mesh, (material: THREE.Material): void =>
      mesh.geometry.addEventListener("dispose", (): void => material.dispose()),
    );
    return;
  }
  for (const material of [depth, distance]) {
    SPARSE_MORPH_DEFORMATION.install(material);
    material.needsUpdate = true;
  }
  SPARSE_MORPH_DEFORMATION.bindShadow?.(mesh);
}
