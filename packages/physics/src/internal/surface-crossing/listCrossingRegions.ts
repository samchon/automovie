import type { ICrossedEdge } from "./ICrossedEdge";
import type { ICrossingPart } from "./ICrossingPart";

/**
 * List the regions of a surface that never change the side of the other one: the pieces that no
 * crossed edge belongs to, and those into which the crossed edges part the others.
 *
 * An edge that comes back to the side it left joins its ends, as one that is not crossed does.
 *
 * @returns The vertices of each region. `regionOf` of the part tells the region of each vertex of
 *   a parted piece.
 */
export function listCrossingRegions(
  part: ICrossingPart,
  crossed: ReadonlyMap<number, ICrossedEdge>,
): readonly ArrayLike<number>[] {
  const { pieces, pieceOf, regionOf, edges, starts, neighbours, links }: ICrossingPart = part;
  if (crossed.size === 0) return pieces;
  const parted: Set<number> = new Set();
  for (const [edge, { turns }] of crossed)
    if (turns !== 0) parted.add(pieceOf[edges[2 * edge]!]!);
  if (parted.size === 0) return pieces;
  const regions: ArrayLike<number>[] = pieces.filter(
    (_: Uint32Array, piece: number): boolean => !parted.has(piece),
  );
  for (const piece of parted) {
    for (const vertex of pieces[piece]!) regionOf[vertex] = -1;
    for (const seed of pieces[piece]!) {
      if (regionOf[seed] !== -1) continue;
      const members: number[] = [seed];
      regionOf[seed] = regions.length;
      for (let i: number = 0; i < members.length; ++i)
        for (let at: number = starts[members[i]!]!; at < starts[members[i]! + 1]!; ++at) {
          const vertex: number = neighbours[at]!;
          if (regionOf[vertex] !== -1) continue;
          const edge: ICrossedEdge | undefined = crossed.get(links[at]!);
          if (edge !== undefined && edge.turns !== 0) continue;
          regionOf[vertex] = regions.length;
          members.push(vertex);
        }
      regions.push(members);
    }
  }
  return regions;
}
