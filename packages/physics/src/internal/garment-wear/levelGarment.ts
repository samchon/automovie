import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
} from "@automovie/interface";

import { prepareNearestOnSegment } from "../disturbance/internal/planar-polygon-edges/prepareNearestOnSegment";
import type { IGarmentLevel } from "../garment-newton/IGarmentLevel";

/**
 * List the particles the support holds, each with its height.
 *
 * The vertices of a waist stay at the waist's level and are free to slide along
 * it. A held band hangs below its rim by its flat distance.
 *
 * @reference GarmentCode d449629979 (MIT), `pygarment/meshgen/garment.py`,
 *   `_add_attachment_labels`.
 */
export function levelGarment(
  cut: Pick<IAutoMovieGarmentCut, "holds" | "pattern">,
  topology: IAutoMovieGarmentTopology,
  level: number,
): IGarmentLevel[] {
  const levels: Map<number, number> = new Map();
  for (const { opening, depth } of cut.holds) {
    if (depth !== undefined)
      for (const { id, edges } of cut.pattern.panels) {
        const readers = edges.flatMap((edge) =>
          edge.opening !== opening
            ? []
            : edge.points.slice(1).map((point, i) =>
                prepareNearestOnSegment(edge.points[i]!, point),
              ),
        );
        if (readers.length)
          for (const [i, point] of topology.flat.entries()) {
            if (topology.panels[i] !== id) continue;
            const below: number = readers.reduce(
              (least, read) => Math.min(least, read(point).distance),
              Infinity,
            );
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
