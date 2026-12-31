import type { ICrossingPart } from "../surface-crossing/ICrossingPart";
import type { RoomFeature } from "./RoomFeature";
import { listNearTriangles } from "./listNearTriangles";

/**
 * List the faces, edges and corners whose own boxes come near a box, each once.
 *
 * @param box Least and greatest corner.
 * @param distance Metres along each axis.
 */
export function listRoomFeatures(
  { tree, indices }: Pick<ICrossingPart, "tree" | "indices">,
  box: ArrayLike<number>,
  distance: number,
): readonly RoomFeature[] {
  const faces: RoomFeature[] = [];
  const edges: Map<string, RoomFeature> = new Map();
  const corners: Map<number, RoomFeature> = new Map();
  // A corner outside the widened box cannot reach the piece. An edge misses when both
  // ends lie beyond the same side. A strict comparison keeps a gap that rounds to a tie.
  function outside(at: number): number {
    let sides: number = 0;
    for (let axis: number = 0; axis < 3; ++axis) {
      const value: number = tree.corner[at + axis]!;
      if (box[axis]! - value > distance) sides |= 1 << axis;
      if (value - box[axis + 3]! > distance) sides |= 1 << (axis + 3);
    }
    return sides;
  }
  for (const k of listNearTriangles(tree, box, distance)) {
    const at: number = 3 * tree.order[k]!;
    const face: RoomFeature = [indices[at]!, indices[at + 1]!, indices[at + 2]!];
    faces.push(face);
    const first: number = outside(9 * k);
    let start: number = first;
    for (let side: number = 0; side < 3; ++side) {
      const from: number = face[side]!;
      const end: number = side === 2 ? first : outside(9 * k + 3 * (side + 1));
      if ((start & end) === 0) {
        const to: number = face[(side + 1) % 3]!;
        const edge: RoomFeature = from < to ? [from, to] : [to, from];
        edges.set(edge.join(), edge);
      }
      if (start === 0) corners.set(from, [from]);
      start = end;
    }
  }
  return [...faces, ...edges.values(), ...corners.values()];
}
