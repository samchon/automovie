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
  // The cut numbers particles by first occurrence. Opening its seams
  // therefore puts each hub's earlier copies immediately before this one.
  let ordered = true;
  for (let i = 1; i < stitches.length; ++i)
    if (stitches[i]![0] < stitches[i - 1]![0]) {
      ordered = false;
      break;
    }
  if (ordered) {
    let first = 0;
    for (let i = 0; i < stitches.length; ++i) {
      const [hub, copy] = stitches[i]!;
      if (hub !== stitches[first]![0]) first = i;
      visit(hub, copy);
      for (let j = first; j < i; ++j) visit(stitches[j]![1], copy);
    }
  } else {
    // Interleaved hubs must keep their original visit order on ties.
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
