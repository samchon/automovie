import type { IAutoMovieGarmentCut, IAutoMovieGarmentTopology } from "@automovie/interface";

import { standGarment } from "./standGarment";

/** Metres that the outer front starts before the inner one. */
const LIFT: number = 0.0038;
/** Metres from the centre front out to where that begins to fade, and to where it ends. */
const FADE: readonly [number, number] = [0.062, 0.1];

/**
 * Start the wearer's left front, and what rises from its neckline, before the right
 * one where both run past the centre front, so that the button stand lies on the other.
 *
 * @returns Metres that a point of a piece starts before its place, by its chart.
 * @reference Humanoit 0.2 (MIT), `src/clothing/jacket-body.js`, `face`: `lap`, which
 *   lifts the outer front.
 * @reference freesewing/freesewing `8a8de5a271` (MIT), `designs/simon/src/frontleft.mjs`:
 *   the left front carries the buttonholes, so it is the outer one.
 */
export function lapGarmentFront(
  { flat, panels }: Pick<IAutoMovieGarmentTopology, "flat" | "panels">,
  placements: IAutoMovieGarmentCut["placements"],
): (panel: string, x: number, y: number) => number {
  const rows: Map<string, { sum: number; count: number; least: number }> = new Map();
  for (const [i, { x, y }] of flat.entries()) {
    const placement = placements[panels[i]!]!;
    if (placement.translation.z <= 0 || placement.around !== "trunk" && placement.around !== "neck") continue;
    const [across] = standGarment(placement, x, y);
    const row = rows.get(panels[i]!) ?? { sum: 0, count: 0, least: Infinity };
    rows.set(panels[i]!, row);
    row.sum += across;
    ++row.count;
    row.least = Math.min(row.least, across);
  }
  const outer: Set<string> = new Set([...rows].flatMap(([id, { sum }]) => sum > 0 ? [id] : []));
  const lapped: boolean = [...outer].some((id) =>
    placements[id]!.around === "trunk" && !placements[id]!.layer && rows.get(id)!.least < 0);
  return (panel, x, y) => {
    if (!lapped || !outer.has(panel)) return 0;
    const t: number = Math.max(0, Math.min(1, (FADE[1] - standGarment(placements[panel]!, x, y)[0]) / (FADE[1] - FADE[0])));
    return LIFT * t * t * (3 - 2 * t);
  };
}
