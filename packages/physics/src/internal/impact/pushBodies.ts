import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import type { IImpactBody } from "./IImpactBody";
import type { IImpactShare } from "./IImpactShare";
import type { IImpactSystem } from "./IImpactSystem";
import { pushImpactRow } from "./pushImpactRow";
import { solveSymmetric } from "./solveSymmetric";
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
  origin: IAutoMovieVector3,
): number {
  if (pushes.length === 0) return 0;
  // A body can be read by a system even if it answers only in another.
  const affected = new Map<number, IReading[]>();
  for (const { on } of pushes)
    if (on.answers && prepared[on.body]) affected.set(on.body, []);
  for (const system of systems)
    for (const [row, shares] of system.rows.entries())
      for (const { body, read } of shares)
        affected.get(body)?.push({ system, row, read });
  let work: number = 0;
  for (const { on, point, impulse, moment } of pushes) {
    const turn: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
      AutoMovieGeometryVector3.cross(AutoMovieGeometryVector3.subtract(point, origin), impulse),
      moment ?? AutoMovieGeometryVector3.create(),
    );
    const sides: readonly IImpactShare[] = writeImpactShares(
      bodies,
      prepared,
      [[on, 1]],
      turn,
      impulse,
      origin,
      false,
    );
    work += pushImpactRow(prepared, sides, 1);
    for (const { body, read: pushRead, moved, answers } of sides) {
      const one: IImpactBody | null = prepared[body];
      if (!one || !(answers ?? moved !== null)) continue;
      const readings: readonly IReading[] | undefined = affected.get(body);
      if (!readings || readings.length === 0) continue;
      const delta: Float64Array = moved ?? solveSymmetric(one.mass, pushRead);
      for (
        const { system: { speeds, scales }, row, read } of
        readings
      )
        for (let at: number = 0; at < read.length; ++at) {
          const term: number = read[at]! * delta[at]!;
          speeds[row] += term;
          scales[row] = Math.max(scales[row], Math.abs(term));
        }
    }
  }
  return work;
}

/** One occurrence of the pushed body in an impact row, in system and row order. */
interface IReading {
  readonly system: IImpactSystem;
  readonly row: number;
  readonly read: Float64Array;
}
