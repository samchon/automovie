import { AutoMovieGeometryMath, AutoMovieGeometrySpatialSearchOperations } from "@automovie/geometry";

import type { ICrossingForm } from "./ICrossingForm";

/**
 * Prepare the form of a surface: weld the vertices that share a place, list its edges, its rims
 * and the pieces that hang together, and divide its triangles into a tree.
 *
 * Vertices are welded where they are given first and stay welded, so a seam that a deformation
 * would open stays shut. A triangle with two corners in one place bounds nothing and is left out.
 */
export function prepareCrossingForm(
  positions: ArrayLike<number>,
  triangles: ArrayLike<number>,
  usedVertices: Uint32Array | null,
): ICrossingForm {
  const count: number = positions.length / 3;
  const welded: Uint32Array = weld(positions, count, usedVertices);
  const corners: number[] = [];
  for (let i: number = 0; i < triangles.length; i += 3) {
    const a: number = welded[triangles[i]!]!;
    const b: number = welded[triangles[i + 1]!]!;
    const c: number = welded[triangles[i + 2]!]!;
    if (a !== b && b !== c && c !== a) corners.push(a, b, c);
  }
  const indices: Uint32Array = Uint32Array.from(corners);

  const edges: number[] = [];
  const edgeKey = AutoMovieGeometryMath.createMeshEdgeKey(count);
  const known: Map<number | string, number> = new Map();
  /** How much more often each edge is run through from its lower vertex than from its higher one. */
  const balance: number[] = [];
  const owned: Int32Array = new Int32Array(indices.length).fill(-1);
  const starts: Uint32Array = new Uint32Array(count + 1);
  for (let i: number = 0; i < indices.length; ++i) {
    const from: number = indices[i]!;
    const to: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    const low: number = Math.min(from, to);
    const high: number = Math.max(from, to);
    const key: number | string = edgeKey(low, high);
    const way: number = from === low ? 1 : -1;
    const held: number | undefined = known.get(key);
    if (held !== undefined) {
      balance[held]! += way;
      continue;
    }
    known.set(key, balance.length);
    owned[i] = balance.length;
    balance.push(way);
    edges.push(low, high);
    ++starts[low + 1]!;
    ++starts[high + 1]!;
  }
  for (let vertex: number = 0; vertex < count; ++vertex)
    starts[vertex + 1]! += starts[vertex]!;
  const neighbours: Uint32Array = new Uint32Array(edges.length);
  const links: Uint32Array = new Uint32Array(edges.length);
  const next: Uint32Array = starts.slice();
  for (let edge: number = 0; 2 * edge < edges.length; ++edge)
    for (let end: number = 0; end < 2; ++end) {
      const at: number = next[edges[2 * edge + end]!]!++;
      neighbours[at] = edges[2 * edge + 1 - end]!;
      links[at] = edge;
    }

  const pieceOf: Int32Array = new Int32Array(count).fill(-1);
  const pieces: Uint32Array[] = [];
  for (const seed of indices) {
    if (pieceOf[seed] !== -1) continue;
    const members: number[] = [seed];
    pieceOf[seed] = pieces.length;
    for (let i: number = 0; i < members.length; ++i)
      for (let at: number = starts[members[i]!]!; at < starts[members[i]! + 1]!; ++at) {
        const vertex: number = neighbours[at]!;
        if (pieceOf[vertex] !== -1) continue;
        pieceOf[vertex] = pieces.length;
        members.push(vertex);
      }
    pieces.push(Uint32Array.from(members));
  }
  return {
    indices,
    edges: Uint32Array.from(edges),
    owned,
    rims: Uint32Array.from(balance.keys()).filter((edge: number): boolean => balance[edge] !== 0),
    starts,
    neighbours,
    links,
    pieces,
    pieceOf,
    tree: AutoMovieGeometrySpatialSearchOperations.buildRayHierarchy(positions, indices),
  };
}

/** Weld only referenced vertices so the chosen representative lies in the placed box. */
function weld(
  positions: ArrayLike<number>,
  count: number,
  usedVertices: Uint32Array | null,
): Uint32Array {
  function compare(a: number, b: number): number {
    return (
      positions[3 * a]! - positions[3 * b]! ||
      positions[3 * a + 1]! - positions[3 * b + 1]! ||
      positions[3 * a + 2]! - positions[3 * b + 2]!
    );
  }
  const order: Uint32Array =
    usedVertices?.slice() ?? Uint32Array.from({ length: count }, (_, i: number): number => i);
  order.sort((a: number, b: number): number => compare(a, b) || a - b);
  const first: Uint32Array = new Uint32Array(count);
  for (let i: number = 0; i < order.length; ++i)
    first[order[i]!] =
      i !== 0 && compare(order[i - 1]!, order[i]!) === 0
        ? first[order[i - 1]!]!
        : order[i]!;
  return first;
}
