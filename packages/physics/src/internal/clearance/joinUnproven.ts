import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";
import { deeperBreach } from "./deeperBreach";

/** Join spans of one parameter that touch each other. They stand in rising order. */
export function joinUnproven(
  spans: readonly AutoMoviePhysicsClearanceProof.ISpan[],
): AutoMoviePhysicsClearanceProof.ISpan[] {
  const joined: AutoMoviePhysicsClearanceProof.ISpan[] = [];
  for (const span of spans) {
    const before: AutoMoviePhysicsClearanceProof.ISpan | undefined = joined[joined.length -
      1];
    if (before === undefined || before.to[0] !== span.from[0])
      joined.push(span);
    else joined[joined.length -
      1] =
      { from: before.from, to: span.to, worst: deeperBreach(before.worst, span.worst) };
  }
  return joined;
}
