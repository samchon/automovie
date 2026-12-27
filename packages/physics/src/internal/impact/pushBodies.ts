import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactBody } from "./IImpactBody";
import type { IImpactShare } from "./IImpactShare";
import type { IImpactSystem } from "./IImpactSystem";
import { pushImpactRow } from "./pushImpactRow";
import { writeImpactShares } from "./writeImpactShares";

/**
 * Give the bodies the pushes that are stated for this second, before anything meets.
 *
 * Speeds and scales of the system change in place.
 *
 * @returns The part of their work that the speeds before give, joules.
 */
export function pushBodies(
  { bodies, pushes }: AutoMoviePhysicsImpact.IProps,
  prepared: readonly (IImpactBody | null)[],
  systems: readonly IImpactSystem[],
  origin: Vector,
): number {
  let work: number = 0;
  for (const { on, point, impulse, moment } of pushes) {
    const turn: Vector = V.add(
      V.cross(V.subtract(point, origin), impulse),
      moment ?? V.create(),
    );
    const sides: readonly IImpactShare[] = writeImpactShares(
      bodies,
      prepared,
      [[on, 1]],
      turn,
      impulse,
      origin,
    );
    work += pushImpactRow(prepared, sides, 1);
    for (const { rows, speeds, scales } of systems)
      for (const { body, moved } of sides)
        for (const [row, reading] of rows.entries())
          for (const { body: other, read } of reading)
            for (
              let at: number = 0;
              moved && other === body && at < read.length;
              ++at
            ) {
              const term: number = read[at] * moved[at];
              speeds[row] += term;
              scales[row] = Math.max(scales[row], Math.abs(term));
            }
  }
  return work;
}
