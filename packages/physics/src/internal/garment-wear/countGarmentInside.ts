import type { IGarmentDistance } from "./IGarmentDistance";
import type { IOpenGarment } from "./IOpenGarment";

/** Test each sewn particle once and count every draw copy on its own panel. */
export function countGarmentInside(
  skin: IGarmentDistance,
  { copies, topology: { panels } }: Pick<IOpenGarment, "copies" | "topology">,
  positions: Float64Array,
): ReadonlyMap<string, number> {
  const counts: Map<string, number> = new Map();
  for (const [particle, rows] of copies.entries()) {
    if (!rows.length) continue;
    const at: number = 3 * particle;
    if (skin([positions[at]!, positions[at + 1]!, positions[at + 2]!]).gap < 0)
      for (const draw of rows) {
        const panel: string = panels[draw]!;
        counts.set(panel, (counts.get(panel) ?? 0) + 1);
      }
  }
  return counts;
}
