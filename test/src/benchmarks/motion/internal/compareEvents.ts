import type * as Physics from "@automovie/physics";

import type { IMotionEvent } from "../IMotionEvent.ts";
import type { IMotionRow } from "../IMotionRow.ts";
import type { IMotionWorkload } from "../IMotionWorkload.ts";

/**
 * Compare the `events` of two rows of one input, for the `compare` of a workload.
 *
 * The solver of the newer version decides which instants are one. Each event that is new, gone or
 * at another instant is a fault.
 */
export function compareEvents(
  base: IMotionRow,
  head: IMotionRow,
  read: IMotionWorkload.IRead,
): readonly string[] {
  const { AutoMoviePhysicsLooseSimulation: solver } = read<typeof Physics>(
    "@automovie/physics",
  );
  return solver.compare({ before: instantsOf(base), after: instantsOf(head) }).map(
    (
      { name, order, before, after }: Physics.AutoMoviePhysicsLooseSimulation.IDifference,
    ): string =>
      `${name}: event ${order + 1} is ${before === null ? "missing in the older version" : `at ${before} s`} and ${after === null ? "missing in the newer one" : `at ${after} s in the newer one`}`,
  );
}

function instantsOf(
  { events }: IMotionRow,
): readonly Physics.AutoMoviePhysicsLooseSimulation.IInstant[] {
  return (events as readonly IMotionEvent[]).map(
    ({ second, kind, subject, counterpart }: IMotionEvent) => ({
      second,
      name: [kind, subject, counterpart ?? "nobody"].join(" / "),
    }),
  );
}
