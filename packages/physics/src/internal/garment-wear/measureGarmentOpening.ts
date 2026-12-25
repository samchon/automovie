import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/**
 * The widest gap between the copies that a seam still has to join.
 *
 * It is the stitch distance the solver already pulls on. The largest one is named where `measureGarmentExtension` names a face, by piece and flat
 * place.
 *
 * @param stitches Pairs of particles of `topology` that the seams draw together.
 * @returns The gap in metres, where its first copy lies in the flat cloth, as a
 *   refusal names it, and its stitch, or null without stitches.
 * @reference Codim-IPC 9c6cbe3a (Apache-2.0), `Library/FEM/Shell/STITCH.h`,
 *   `Compute_Stitch_Energy`: `x0 - (x1 * (1 - ratio) + x2 * ratio)`, with ratio 0
 *   because our stitches tie a vertex to a vertex.
 */
export function measureGarmentOpening(
  topology: Pick<IAutoMovieGarmentTopology, "particles" | "flat" | "panels">,
  stitches: readonly (readonly [number, number])[],
  pose: ArrayLike<number>,
): { gap: number; place: string; pair: readonly [number, number] } | null {
  let widest: readonly [number, number] | undefined;
  let gap: number = 0;
  for (const pair of stitches) {
    const [a, b] = pair;
    const distance: number = AutoMovieGeometryMath.hypot(
      pose[3 * a]! - pose[3 * b]!,
      pose[3 * a + 1]! - pose[3 * b + 1]!,
      pose[3 * a + 2]! - pose[3 * b + 2]!,
    );
    if (widest === undefined || distance > gap) {
      widest = pair;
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
