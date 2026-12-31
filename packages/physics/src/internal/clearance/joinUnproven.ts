import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import { deeperBreach } from "./deeperBreach";

/**
 * Join touching spans in rising order. For an ordered search that ran out
 * of poses, keep unfinished spans separate. Their shared endpoints may
 * hold the only witnesses within a half-open opening interval. A deeper
 * witness at the excluded end would otherwise replace those contacts.
 */
export function joinUnproven(
  spans: readonly AutoMoviePhysicsClearanceProof.ISpan[],
  separateUnfinished: boolean = false,
): AutoMoviePhysicsClearanceProof.ISpan[] {
  const joined: AutoMoviePhysicsClearanceProof.ISpan[] = [];
  for (
    const span of
    [...spans].sort((one, other) => one.from[0]! - other.from[0]!)
  ) {
    const before: AutoMoviePhysicsClearanceProof.ISpan | undefined = joined.at(
      -1,
    );
    if (
      before === undefined ||
      before.to[0] !== span.from[0] ||
      (separateUnfinished && (before.least === -Infinity || span.least === -Infinity))
    )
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
