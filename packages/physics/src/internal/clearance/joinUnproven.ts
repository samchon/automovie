import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import { deeperBreach } from "./deeperBreach";

/** Join spans of one parameter that touch each other, and put them in rising order. */
export function joinUnproven(
  spans: readonly AutoMoviePhysicsClearanceProof.ISpan[],
): AutoMoviePhysicsClearanceProof.ISpan[] {
  const joined: AutoMoviePhysicsClearanceProof.ISpan[] = [];
  for (
    const span of
    [...spans].sort((one, other) => one.from[0]! - other.from[0]!)
  ) {
    const before: AutoMoviePhysicsClearanceProof.ISpan | undefined = joined.at(
      -1,
    );
    if (before === undefined || before.to[0] !== span.from[0])
      joined.push(span);
    else
      joined[joined.length - 1] = {
        from: before.from,
        to: span.to,
        least: Math.min(before.least, span.least),
        worst: deeperBreach(before.worst, span.worst),
        missed: { from: before.missed.from, to: span.missed.to },
      };
  }
  return joined;
}
