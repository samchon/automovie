import * as THREE from "three";

import { LOOSE_MATTER } from "../loose-matter/LOOSE_MATTER";
import { matrixIn } from "../loose-matter/matrixIn";
import { isAutoMovieSkinnedMesh } from "../three-kinds/isAutoMovieSkinnedMesh";
import { isMesh } from "../three-kinds/isMesh";
import { SURFACE_LAYER } from "./SURFACE_LAYER";

/**
 * Read the drawn surface of one link as triangles in the axes of the link.
 *
 * A mesh belongs to the link of the nearest node above it that a link moves. A corner of a skin
 * belongs to the link of the bone that holds most of it, and a triangle of a skin to a link that
 * all its corners belong to. The model has to be at rest now.
 *
 * @param links Number of the link of each node that a link moves, the object itself among them.
 * @param toLink What turns the axes of the object into those of the link at rest.
 * @param within Parts of the model that count, or `null` for all.
 */
export function surfaceOfLink(
  object: THREE.Object3D,
  links: ReadonlyMap<THREE.Object3D, number>,
  link: number,
  toLink: THREE.Matrix4,
  within: ReadonlySet<THREE.Object3D> | null,
): { readonly positions: readonly number[]; readonly indices: readonly number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  object.updateWorldMatrix(true, true);
  object.traverse((node): void => {
    if (!isMesh(node) || node.userData[SURFACE_LAYER] === true || node.userData[LOOSE_MATTER] === true) return;
    if (within && !hasAbove(node, within)) return;
    const { attributes, index }: THREE.BufferGeometry = node.geometry;
    if (!attributes.position) return;
    const owner: (corner: number) => number = isAutoMovieSkinnedMesh(node)
      ? ownerInSkin(node, links)
      : ((all): (() => number) => (): number => all)(linkAbove(node, links));
    const place: THREE.Matrix4 = toLink.clone().multiply(matrixIn(object, node));
    // A mirrored mesh turns its triangles around.
    const order: readonly number[] = place.determinant() < 0 ? [0, 2, 1] : [0, 1, 2];
    const first: number = positions.length / 3;
    const numbers: Map<number, number> = new Map();
    const at: THREE.Vector3 = new THREE.Vector3();
    const count: number = index?.count ?? attributes.position.count;
    for (let start: number = 0; start + 2 < count; start += 3) {
      const corners: readonly number[] = order.map((side): number => index?.getX(start + side) ?? start + side);
      if (corners.some((corner): boolean => owner(corner) !== link)) continue;
      for (const corner of corners) {
        let number: number | undefined = numbers.get(corner);
        if (number === undefined) {
          number = first + numbers.size;
          numbers.set(corner, number);
          node.getVertexPosition(corner, at).applyMatrix4(place);
          positions.push(at.x, at.y, at.z);
        }
        indices.push(number);
      }
    }
  });
  return { positions, indices };
}

/** The link that moves a node, -1 when none does. */
function linkAbove(
  node: THREE.Object3D,
  links: ReadonlyMap<THREE.Object3D, number>,
): number {
  for (let at: THREE.Object3D | null = node; at; at = at.parent) {
    const link: number | undefined = links.get(at);
    if (link !== undefined) return link;
  }
  return -1;
}

/** Read the link of the bone that holds most of each corner of a skin. */
function ownerInSkin(
  { geometry: { attributes: { skinIndex, skinWeight } }, skeleton }: THREE.SkinnedMesh,
  links: ReadonlyMap<THREE.Object3D, number>,
): (corner: number) => number {
  const owners: readonly number[] = skeleton.bones.map((bone): number => linkAbove(bone, links));
  return (corner): number => {
    if (!skinIndex || !skinWeight) return -1;
    let [best, most]: [number, number] = [-1, 0];
    for (let slot: number = 0; slot < skinWeight.itemSize; ++slot) {
      const weight: number = skinWeight.getComponent(corner, slot);
      if (weight > most) [best, most] = [owners[skinIndex.getComponent(corner, slot)] ?? -1, weight];
    }
    return best;
  };
}

function hasAbove(node: THREE.Object3D, those: ReadonlySet<THREE.Object3D>): boolean {
  for (let at: THREE.Object3D | null = node; at; at = at.parent)
    if (those.has(at)) return true;
  return false;
}
