import { AutoMovieGeometryDisjointSetOperations } from "@automovie/geometry";
import type { IAutoMovieRecoveryIndexedMesh } from "@automovie/interface";

import { keyRecoveryMeshEdge } from "../mesh-topology/keyRecoveryMeshEdge";
import type { IRecoveryLevelContour } from "./IRecoveryLevelContour";
import type { IRecoveryLevelGroup } from "./IRecoveryLevelGroup";

const createDisjointSet = AutoMovieGeometryDisjointSetOperations.createDisjointSet;
const findDisjointSet = AutoMovieGeometryDisjointSetOperations.findDisjointSet;
const joinDisjointSet = AutoMovieGeometryDisjointSetOperations.joinDisjointSet;

/**
 * Find which curves below a height continue in which curves above it.
 *
 * Curves belong together when they share a point of the plane or are joined by
 * faces or border lines that lie in it. These are all of the surface at the
 * height, so no curve is matched by distance.
 *
 * @param skin The mesh with its canonical addresses.
 * @param below The curves of the cut from below.
 * @param above The curves of the cut from above.
 * @param flat The faces that lie in the plane.
 * @param borders The border lines that lie in the plane.
 */
export function groupRecoveryLevelContours(
  skin: IAutoMovieRecoveryIndexedMesh,
  below: readonly IRecoveryLevelContour[],
  above: readonly IRecoveryLevelContour[],
  flat: readonly number[],
  borders: readonly IRecoveryLevelContour[],
): IRecoveryLevelGroup[] {
  const lines: readonly IRecoveryLevelContour[] = [
    ...below,
    ...above,
    ...borders,
  ];
  const size: number = lines.length + flat.length;
  const parent: number[] = createDisjointSet(size);
  const owners: Map<number, number> = new Map();
  function claim(node: number, item: number): void {
    const owner: number | undefined = owners.get(node);
    if (owner === undefined) owners.set(node, item);
    else joinDisjointSet(parent, item, owner);
  }
  lines.forEach((contour: IRecoveryLevelContour, item: number): void => {
    for (const node of contour.nodes) claim(node, item);
  });
  flat.forEach((face: number, i: number): void => {
    for (const vertex of skin.triangles[face]!)
      claim(keyRecoveryMeshEdge(skin.canon[vertex]!, skin.canon[vertex]!), lines.length + i);
  });
  const groups: Map<number, IRecoveryLevelGroup> = new Map();
  for (let item: number = 0; item < size; item++) {
    const root: number = findDisjointSet(parent, item);
    let group: IRecoveryLevelGroup | undefined = groups.get(root);
    if (group === undefined) {
      group = { below: [], above: [], faces: [], borders: [], kind: "change" };
      groups.set(root, group);
    }
    if (item < below.length) group.below.push(item);
    else if (item < below.length + above.length)
      group.above.push(item - below.length);
    else if (item < lines.length)
      group.borders.push(item - below.length - above.length);
    else group.faces.push(flat[item - lines.length]!);
  }
  for (const group of groups.values()) {
    const curves: IRecoveryLevelContour[] = [
      ...group.below.map((i: number): IRecoveryLevelContour => below[i]!),
      ...group.above.map((i: number): IRecoveryLevelContour => above[i]!),
    ];
    if (group.faces.length > 0 || group.borders.length > 0) continue;
    if (curves.length === 1)
      group.kind = curves[0]!.nodes.length === 1 ? "tip" : "change";
    else if (
      group.below.length === 1 &&
      group.above.length === 1 &&
      same(curves[0]!, curves[1]!)
    )
      group.kind = "pass";
  }
  return [...groups.values()];
}

function same(a: IRecoveryLevelContour, b: IRecoveryLevelContour): boolean {
  const count: number = a.nodes.length;
  if (a.closed !== b.closed || count !== b.nodes.length) return false;
  if (!a.closed)
    return (
      a.nodes.every((node: number, i: number): boolean => node === b.nodes[i]) ||
      a.nodes.every((node: number, i: number): boolean => node === b.nodes[count - 1 - i])
    );
  return b.nodes.some(
    (start: number, turn: number): boolean =>
      start === a.nodes[0] &&
      a.nodes.every((node: number, i: number): boolean => node === b.nodes[(i + turn) % count]),
  );
}
