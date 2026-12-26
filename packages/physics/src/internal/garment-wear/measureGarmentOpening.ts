import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/**
 * The widest gap between the copies that a seam still has to join.
 *
 * Stitches join each group of copies to its first member. They constrain the
 * solve with a spanning tree, but a seam is closed only when all pairs meet.
 *
 * @param stitches Pairs of particles of `topology` that the seams draw together.
 * @param allowance If supplied, rank gaps by their excess over this local thickness.
 * @returns The gap in metres, where its first copy lies in the flat cloth, as a
 *   refusal names it, and its stitch, or null without stitches.
 * @reference [Codim-IPC](https://github.com/ipc-sim/Codim-IPC): stitch gap distance
 *   between seam-paired vertices
 */
export function measureGarmentOpening(
  topology: Pick<IAutoMovieGarmentTopology, "particles" | "flat" | "panels">,
  stitches: readonly (readonly [number, number])[],
  pose: ArrayLike<number>,
  allowance?: (a: number, b: number) => number,
): { gap: number; place: string; pair: readonly [number, number] } | null {
  let widest: readonly [number, number] | undefined;
  let gap: number = 0;
  let excess: number = -Infinity;
  const siblings = new Map<number, number[]>();
  for (const [hub, copy] of stitches) {
    visit(hub, copy);
    let row = siblings.get(hub);
    if (!row) {
      row = [];
      siblings.set(hub, row);
    }
    for (const other of row) visit(other, copy);
    row.push(copy);
  }
  function visit(a: number, b: number): void {
    const distance: number = AutoMovieGeometryMath.hypot(
      pose[3 * a]! - pose[3 * b]!,
      pose[3 * a + 1]! - pose[3 * b + 1]!,
      pose[3 * a + 2]! - pose[3 * b + 2]!,
    );
    const remaining: number = distance - (allowance?.(a, b) ?? 0);
    if (widest === undefined || remaining > excess) {
      excess = remaining;
      widest = [a, b];
      gap = distance;
    }
  }
  if (widest === undefined) return null;
  const vertex: number = topology.particles.indexOf(widest[0]);
  const { x, y } = topology.flat[vertex]!;
  return {
    gap,
    place: `"${topology.panels[vertex]}" at (${x.toFixed(3)}, ${y.toFixed(3)})`,
    pair: widest,
  };
}
