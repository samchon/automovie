import type { ILooseCharts } from "./ILooseCharts";
import type { ILooseFacet } from "./ILooseFacet";

/**
 * Join triangles that lie flat into the pieces that they were parted from.
 *
 * Two triangles belong to one piece where both ends of a common edge lie at the same places in both.
 * An edge that a seam closes lies elsewhere in each of them. A point that a piece holds at two
 * places, as at the sides of a dart, has none there.
 *
 * @param sheets The triangles of each sheet and the number of its first point.
 * @param count How many points the request has.
 */
export function layCharts(
  sheets: readonly { readonly first: number; readonly facets: readonly Facet[] }[],
  count: number,
): ILooseCharts {
  const parents: number[] = [];
  function rootOf(cell: number): number {
    let root: number = cell;
    while (parents[root] !== root) root = parents[root]!;
    for (let at: number = cell; at !== root;) {
      const next: number = parents[at]!;
      parents[at] = root;
      at = next;
    }
    return root;
  }
  const entries: Map<number, readonly [number, number] | null>[] = Array.from(
    { length: count },
    () => new Map(),
  );
  for (const { first, facets } of sheets) {
    const base: number = parents.length;
    let maxPoint: number = 0;
    for (let i: number = 0; i < facets.length; ++i) {
      const pts = facets[i]!.points;
      if (pts[0]! > maxPoint) maxPoint = pts[0]!;
      if (pts[1]! > maxPoint) maxPoint = pts[1]!;
      if (pts[2]! > maxPoint) maxPoint = pts[2]!;
    }
    const stride: number = maxPoint + 1;
    /** Triangles at an edge, by the packed numbers of its points. */
    const sides: Map<number, number[]> = new Map();
    for (const [cell, { points }] of facets.entries()) {
      parents.push(base + cell);
      for (let k: number = 0; k < 3; ++k) {
        const a: number = points[k]!;
        const b: number = points[(k + 1) % 3]!;
        const key: number = a < b ? a * stride + b : b * stride + a;
        const met: number[] | undefined = sides.get(key);
        if (!met) {
          sides.set(key, [cell]);
          continue;
        }
        for (const other of met)
          if (
            agree(facets[cell]!, facets[other]!, a) &&
            agree(facets[cell]!, facets[other]!, b)
          )
            parents[rootOf(base + cell)] = rootOf(base + other);
        met.push(cell);
      }
    }
    for (const [cell, { points, corners }] of facets.entries()) {
      const piece: number = rootOf(base + cell);
      for (const [k, point] of points.entries()) {
        const held: Map<number, readonly [number, number] | null> = entries[first +
          point]!;
        const known: readonly [number, number] | null | undefined = held.get(
          piece,
        );
        const [x, y] = corners[k]!;
        if (known === undefined) held.set(piece, [x, y]);
        else if (known !== null && (known[0] !== x ||
          known[1] !== y))
          held.set(piece, null);
      }
    }
  }
  const starts: Uint32Array = new Uint32Array(count + 1);
  const pieces: number[] = [];
  const places: number[] = [];
  for (const [point, held] of entries.entries()) {
    for (const [piece, place] of held)
      if (place !== null) {
        pieces.push(piece);
        places.push(...place);
      }
    starts[point + 1] = pieces.length;
  }
  return {
    starts,
    pieces: Uint32Array.from(pieces),
    places: Float64Array.from(places),
  };
}

type Facet = Pick<ILooseFacet, "points" | "corners">;

/** Tell whether two triangles hold a point of both at one place. */
function agree(one: Facet, other: Facet, point: number): boolean {
  const [x, y] = one.corners[one.points.indexOf(point)]!;
  const [u, v] = other.corners[other.points.indexOf(point)]!;
  return x === u && y === v;
}
