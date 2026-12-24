import type { AutoMoviePhysicsClearanceProof } from "../../services/AutoMoviePhysicsClearanceProof";

/** Take the deeper one of two breaches, the first of equal ones, or `null` when there is none. */
export function deeperBreach(
  first: AutoMoviePhysicsClearanceProof.IWorst | null,
  second: AutoMoviePhysicsClearanceProof.IWorst | null,
): AutoMoviePhysicsClearanceProof.IWorst | null {
  if (first === null || second === null) return first === null ? second : first;
  return second.distance < first.distance ? second : first;
}
