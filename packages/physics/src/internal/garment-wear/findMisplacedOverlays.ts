import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import { firstGarmentRow } from "./firstGarmentRow";

/**
 * List the overlays whose piece does not start on the stated face of the piece
 * below. Contact keeps the two on the sides where they start, so the stitches
 * could never bring such a piece round.
 *
 * @param positions World `XYZ` triples per draw vertex, each piece still flat.
 */
export function findMisplacedOverlays(
  { overlays = [], indices }: Pick<IAutoMovieGarmentTopology, "overlays" | "indices">,
  positions: ArrayLike<number>,
): IAutoMovieGarmentTopology.IOverlay[] {
  if (!overlays.length) return [];
  const row = firstGarmentRow(indices);
  return overlays.filter(({ side, above, below }) => {
    // A flat piece has one normal, which any face at its first station gives.
    const at: number = row(below[0]!);
    const face: number = at - at % 3;
    const [a, b, c] = [0, 1, 2].map((k) => 3 * indices[face + k]!) as [number, number, number];
    const edge = (to: number, k: number): number => positions[to + k]! - positions[a + k]!;
    const normal: number[] = [0, 1, 2].map((k) => {
      const [u, v] = [(k + 1) % 3, (k + 2) % 3];
      return edge(b, u) * edge(c, v) - edge(b, v) * edge(c, u);
    });
    const outward: number = side === "outer" ? 1 : -1;
    return above.some((draw) =>
      outward * normal.reduce((sum, n, k) => sum + n * edge(3 * draw, k), 0) <= 0);
  });
}
