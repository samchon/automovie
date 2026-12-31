import type { IClearancePair } from "./IClearancePair";
import type { IClearanceSurface } from "./IClearanceSurface";
import { SURFACE_TREE_HEADER } from "./SURFACE_TREE_HEADER";
import { projectCorner } from "./projectCorner";
import { simplicesStayApart } from "./simplicesStayApart";
import { turnDirection } from "./turnDirection";

/** Node pairs and parameter boxes that one span of one pair may read. */
const SPACE_TIME_BOXES: number = 4096;

/** The triangles of one surface placed at both ends of a span, in the frame of the common carrier. */
interface ISide {
  readonly surface: IClearanceSurface;
  readonly link: number;
  /** Box of a node around its places at both ends, by node. */
  readonly boxes: Map<number, Float64Array>;
  /** Corners of a triangle at the start and then at the end, by its place in the tree. */
  readonly triangles: Map<number, Float64Array>;
}

/**
 * Prove that the triangles of two rigid surfaces stay apart over a whole span, without placing any
 * pose between its ends.
 *
 * Each corner is taken to move straight between its two places in the frame of the common carrier.
 * Its real way leaves that line by at most `deviation`, which the certified acceleration of the
 * pair gives, so the pair stays apart when the straight ways keep the gap and that much more. The
 * trees of both surfaces are walked over the boxes their nodes sweep, and for each remaining pair of
 * triangles the three vertex-face pairs of each and the nine edge-edge pairs are tried.
 *
 * Two surfaces that are apart at the start can first come together only at one of these pairs, so
 * the caller must know that they do not cross or hold each other at the start of the span.
 *
 * @returns `true` only when a proof is found. `false` says nothing: for a part that is not made of
 *   meshes alone, and when the boxes of this span are spent.
 */
export function surfacePairStaysApart(
  { a, b, common, gap }: IClearancePair,
  from: Float64Array,
  to: Float64Array,
  deviation: number,
  slack: number,
): boolean {
  const budget: { boxes: number } = { boxes: SPACE_TIME_BOXES };
  const sides = (part: IClearancePair["a"]): ISide[] | null => {
    const found: ISide[] = [];
    for (const solid of part.solids) {
      if (solid.type !== "surface" || solid.floor !== null) return null;
      if (solid.tree.length === SURFACE_TREE_HEADER + 8 * solid.tree[0]!) return null;
      found.push({ surface: solid, link: part.link, boxes: new Map(), triangles: new Map() });
    }
    return found.length > 0 ? found : null;
  };
  const left: ISide[] | null = sides(a);
  const right: ISide[] | null = sides(b);
  if (left === null || right === null) return false;

  const point: Float64Array = new Float64Array(4);
  const out: Float64Array = new Float64Array(3);
  let rounding: number = 0;
  /** Write a corner of a surface as it stands at one end of the span. */
  function stand(
    side: ISide,
    x: number,
    y: number,
    z: number,
    places: Float64Array,
    into: Float64Array,
    at: number,
  ): void {
    const origin: Float64Array | undefined = side.surface.corners.origin;
    point[0] = x + (origin?.[0] ?? 0);
    point[1] = y + (origin?.[1] ?? 0);
    point[2] = z + (origin?.[2] ?? 0);
    // Positions are subtracted from those of A's link before the corner is added.
    const scale: number = projectCorner(places, 7 * side.link, 7 * a.link, point, 0, out);
    rounding = Math.max(rounding, 1024 * (Number.EPSILON * scale + Number.MIN_VALUE));
    if (common >= 0) turnDirection(places, 7 * common, -1, out[0]!, out[1]!, out[2]!, out);
    into.set(out, at);
  }
  function boxOf(side: ISide, node: number): Float64Array {
    let box: Float64Array | undefined = side.boxes.get(node);
    if (box !== undefined) return box;
    box = Float64Array.of(Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity);
    const tree: Float64Array = side.surface.tree;
    const own: number = SURFACE_TREE_HEADER + 8 * node;
    const moved: Float64Array = new Float64Array(3);
    for (const places of [from, to])
      for (let mask: number = 0; mask < 8; ++mask) {
        stand(
          side,
          tree[own + (mask & 1 ? 3 : 0)]!,
          tree[own + (mask & 2 ? 4 : 1)]!,
          tree[own + (mask & 4 ? 5 : 2)]!,
          places,
          moved,
          0,
        );
        for (let axis: number = 0; axis < 3; ++axis) {
          box[axis] = Math.min(box[axis]!, moved[axis]!);
          box[axis + 3] = Math.max(box[axis + 3]!, moved[axis]!);
        }
      }
    side.boxes.set(node, box);
    return box;
  }
  function triangleOf(side: ISide, place: number): Float64Array {
    let corners: Float64Array | undefined = side.triangles.get(place);
    if (corners !== undefined) return corners;
    corners = new Float64Array(18);
    const tree: Float64Array = side.surface.tree;
    const own: number = SURFACE_TREE_HEADER + 8 * tree[0]! + 9 * place;
    for (let end: number = 0; end < 2; ++end)
      for (let vertex: number = 0; vertex < 3; ++vertex)
        stand(
          side,
          tree[own + 3 * vertex]!,
          tree[own + 3 * vertex + 1]!,
          tree[own + 3 * vertex + 2]!,
          end === 0 ? from : to,
          corners,
          9 * end + 3 * vertex,
        );
    side.triangles.set(place, corners);
    return corners;
  }
  /** The corners of some vertices of a placed triangle, at the start and then at the end. */
  function feature(triangle: Float64Array, vertices: readonly number[]): Float64Array {
    const found: Float64Array = new Float64Array(6 * vertices.length);
    vertices.forEach((vertex, i) => {
      found.set(triangle.subarray(3 * vertex, 3 * vertex + 3), 3 * i);
      found.set(triangle.subarray(9 + 3 * vertex, 12 + 3 * vertex), 3 * (vertices.length + i));
    });
    return found;
  }
  // The allowance for rounding grows with the corners placed, so it is read at each use.
  function need(one: ISide, other: ISide): number {
    const spread: number = one.surface.spread + other.surface.spread +
      (one.surface.corners.turnError ?? 0) + (other.surface.corners.turnError ?? 0);
    return (Math.max(0, gap - slack) + deviation + spread + rounding) * (1 + 8 * Number.EPSILON);
  }
  function trianglesStayApart(one: ISide, first: Float64Array, other: ISide, second: Float64Array): boolean {
    const bound: number = need(one, other);
    const faceA: Float64Array = feature(first, [0, 1, 2]);
    const faceB: Float64Array = feature(second, [0, 1, 2]);
    for (let vertex: number = 0; vertex < 3; ++vertex)
      if (
        !simplicesStayApart(feature(second, [vertex]), faceA, bound, budget) ||
        !simplicesStayApart(feature(first, [vertex]), faceB, bound, budget)
      )
        return false;
    for (let i: number = 0; i < 3; ++i)
      for (let j: number = 0; j < 3; ++j)
        if (!simplicesStayApart(
          feature(first, [i, (i + 1) % 3]), feature(second, [j, (j + 1) % 3]), bound, budget,
        ))
          return false;
    return true;
  }
  function surfacesStayApart(one: ISide, other: ISide): boolean {
    const first: Float64Array = one.surface.tree;
    const second: Float64Array = other.surface.tree;
    const open: number[] = [0, 0];
    while (open.length > 0) {
      if (--budget.boxes < 0) return false;
      const nodeB: number = open.pop()!;
      const nodeA: number = open.pop()!;
      const boxA: Float64Array = boxOf(one, nodeA);
      const boxB: Float64Array = boxOf(other, nodeB);
      const x: number = Math.max(0, boxA[0]! - boxB[3]!, boxB[0]! - boxA[3]!);
      const y: number = Math.max(0, boxA[1]! - boxB[4]!, boxB[1]! - boxA[4]!);
      const z: number = Math.max(0, boxA[2]! - boxB[5]!, boxB[2]! - boxA[5]!);
      if (Math.sqrt(x * x + y * y + z * z) * (1 - 8 * Number.EPSILON) > need(one, other)) continue;
      const atA: number = SURFACE_TREE_HEADER + 8 * nodeA;
      const atB: number = SURFACE_TREE_HEADER + 8 * nodeB;
      const countA: number = first[atA + 7]!;
      const countB: number = second[atB + 7]!;
      if (countA > 0 && countB > 0) {
        for (let i: number = 0; i < countA; ++i)
          for (let j: number = 0; j < countB; ++j)
            if (!trianglesStayApart(
              one, triangleOf(one, first[atA + 6]! + i), other, triangleOf(other, second[atB + 6]! + j),
            ))
              return false;
      } else if (countA === 0) open.push(nodeA + 1, nodeB, first[atA + 6]!, nodeB);
      else open.push(nodeA, nodeB + 1, nodeA, second[atB + 6]!);
    }
    return true;
  }

  return left.every((one) => right.every((other) => surfacesStayApart(one, other)));
}
