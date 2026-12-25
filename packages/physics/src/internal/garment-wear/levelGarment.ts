import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySegmentGeometryOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { IGarmentLevel } from "./IGarmentLevel";

const { segmentShare } = AutoMovieGeometrySegmentGeometryOperations;

/**
 * List the particles the support holds, each with its height.
 *
 * The vertices of a waist stay at the waist's level and are free to slide along
 * it. A held band hangs below its rim by its flat distance.
 *
 * @reference [GarmentCode](https://github.com/maria-korosteleva/GarmentCode):
 *   labelling garment rim particles for support height holds
 */
export function levelGarment(
  cut: Pick<IAutoMovieGarmentCut, "holds" | "pattern">,
  topology: IAutoMovieGarmentTopology,
  level: number,
): IGarmentLevel[] {
  const levels: Map<number, number> = new Map();
  for (const { opening, depth } of cut.holds) {
    if (depth !== undefined)
      for (const { id, edges, openings = [] } of cut.pattern.panels) {
        const runs = [...edges, ...openings.flatMap(({ lips }) => lips)].flatMap((edge) =>
          edge.opening !== opening
            ? []
            : edge.points.slice(1).map((end, i) => ({
                from: edge.points[i]!,
                along: { x: end.x - edge.points[i]!.x, y: end.y - edge.points[i]!.y },
              })),
        );
        if (runs.length)
          for (const [i, point] of topology.flat.entries()) {
            if (topology.panels[i] !== id) continue;
            const below: number = Math.min(...runs.map((run) => measureOff(point, run)));
            if (below <= depth)
              levels.set(topology.particles[i]!, level - below);
          }
      }
    // An opening's last run also ends on the rim.
    for (const { particles, names } of topology.rims)
      for (const [i, name] of names.entries())
        if (name === opening) {
          levels.set(particles[i]!, level);
          levels.set(particles[(i + 1) % particles.length]!, level);
        }
  }
  return Array.from(levels, ([particle, height]) => ({ particle, height }));
}

/** Metres from a place of a flat piece to a straight run of its edge. */
function measureOff(
  { x, y }: IAutoMovieVector2,
  { from, along }: { readonly from: IAutoMovieVector2; readonly along: IAutoMovieVector2 },
): number {
  const share: number = segmentShare(
    (x - from.x) * along.x + (y - from.y) * along.y,
    along.x * along.x + along.y * along.y,
  );
  return AutoMovieGeometryMath.hypot(x - from.x - share * along.x, y - from.y - share * along.y);
}
