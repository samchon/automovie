import * as THREE from "three";

import { LOOSE_MATTER } from "../loose-matter/LOOSE_MATTER";
import { matrixIn } from "../loose-matter/matrixIn";
import type { VisitSkinInfluences } from "../skeletal-pose/VisitSkinInfluences";
import { prepareSkinInfluenceVisit } from "../skeletal-pose/prepareSkinInfluenceVisit";
import { isMesh } from "../three-kinds/isMesh";
import { isSkinnedMesh } from "../three-kinds/isSkinnedMesh";
import type { ILinkSurfaceTriangle } from "./ILinkSurfaceTriangle";
import { SURFACE_LAYER } from "./SURFACE_LAYER";

/**
 * Read the drawn surface of one link as triangles in the axes of the link.
 *
 * A mesh belongs to the link of the nearest node above it that a link moves. A
 * triangle of a skin belongs to the link whose bones hold the largest combined
 * weight across its three corners, so triangles straddling a joint are kept on
 * exactly one link without leaving gaps. Each triangle records its carrier mesh
 * and corners so matter laid over a skin bends with it. The model has to be at
 * rest now.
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
): {
  readonly positions: readonly number[];
  readonly indices: readonly number[];
  readonly triangles: readonly ILinkSurfaceTriangle[];
} {
  const positions: number[] = [];
  const indices: number[] = [];
  const triangles: ILinkSurfaceTriangle[] = [];
  object.updateWorldMatrix(true, true);
  object.traverse((node): void => {
    if (
      !isMesh(node) ||
      node.userData[SURFACE_LAYER] === true ||
      node.userData[LOOSE_MATTER] === true
    )
      return;
    if (within && !hasAbove(node, within)) return;
    const { attributes, index }: THREE.BufferGeometry = node.geometry;
    if (!attributes.position) return;
    const owner: (corners: readonly [number, number, number]) => number =
      isSkinnedMesh(node)
        ? triangleOwnerInSkin(node, links)
        : ((all: number): (() => number) => (): number => all)(
            linkAbove(node, links),
          );
    const place: THREE.Matrix4 = toLink.clone().multiply(matrixIn(object, node));
    const toMesh: THREE.Matrix4 = place.clone().invert();
    // A mirrored mesh turns its triangles around.
    const order: readonly [number, number, number] =
      place.determinant() < 0 ? [0, 2, 1] : [0, 1, 2];
    const first: number = positions.length / 3;
    const numbers: Map<number, number> = new Map();
    const at: THREE.Vector3 = new THREE.Vector3();
    const count: number = index?.count ?? attributes.position.count;
    for (let start: number = 0; start + 2 < count; start += 3) {
      const corners: readonly [number, number, number] = [
        index?.getX(start + order[0]) ?? start + order[0],
        index?.getX(start + order[1]) ?? start + order[1],
        index?.getX(start + order[2]) ?? start + order[2],
      ];
      if (owner(corners) !== link) continue;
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
      triangles.push({ mesh: node, corners, toMesh });
    }
  });
  return { positions, indices, triangles };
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

/** Read the link whose bones hold the greatest combined weight over a triangle's three corners. */
function triangleOwnerInSkin(
  mesh: THREE.SkinnedMesh,
  links: ReadonlyMap<THREE.Object3D, number>,
): (corners: readonly [number, number, number]) => number {
  const visit: VisitSkinInfluences | undefined = prepareSkinInfluenceVisit(
    mesh.geometry,
  );
  if (visit === undefined) return (): number => -1;
  const owners: readonly number[] = mesh.skeleton.bones.map(
    (bone: THREE.Bone): number => linkAbove(bone, links),
  );
  const totals: Map<number, number> = new Map();
  return (corners: readonly [number, number, number]): number => {
    totals.clear();
    for (const corner of corners)
      visit(corner, (joint: number, weight: number): void => {
        const owner: number = owners[joint] ?? -1;
        if (owner >= 0 && weight > 0)
          totals.set(owner, (totals.get(owner) ?? 0) + weight);
      });
    let best: number = -1;
    let most: number = 0;
    for (const [owner, weight] of totals)
      if (weight > most || (weight === most && (best < 0 || owner < best))) {
        best = owner;
        most = weight;
      }
    return best;
  };
}

function hasAbove(
  node: THREE.Object3D,
  those: ReadonlySet<THREE.Object3D>,
): boolean {
  for (let at: THREE.Object3D | null = node; at; at = at.parent)
    if (those.has(at)) return true;
  return false;
}
