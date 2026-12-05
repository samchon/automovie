import type { IAutoMovieMotionHumanPhases } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import type { IKeyed } from "./IKeyed";

/**
 * The keys' seconds, refused when there are fewer than two or an instant does
 * not come after the one before.
 */
export function timed<Instant extends string>(
  phases: IAutoMovieMotionHumanPhases<Instant>,
  keys: readonly IKeyed<Instant>[],
): number[] {
  if (keys.length < 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "keys",
      value: keys.length,
      feasible: { kind: "range", minimum: 2, maximum: null, unit: "" },
      reason: `${keys.length} key cannot make a movement`,
      fix: "give at least two keys at rising instants",
    });
  const times: number[] = keys.map((key: IKeyed<Instant>): number =>
    phases.time(key.time),
  );
  times.forEach((time: number, i: number): void => {
    if (i > 0 && !(time > times[i - 1]!))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `keys[${i}].time`,
        value: keys[i]!.time,
        feasible: {
          kind: "range",
          minimum: times[i - 1]!,
          maximum: null,
          unit: "s",
          open: "minimum",
        },
        reason: `"${keys[i]!.time}" falls at ${time} s, not after the key before at ${times[i - 1]} s`,
        fix: "order the keys by their instants, each after the one before",
      });
  });
  return times;
}
