import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearancePair } from "./IClearancePair";
import { boundPartTravel } from "./boundPartTravel";

/** Bound the way of the points of both sides, seen from the link that carries both. */
export function boundPairTravel(
  links: readonly AutoMoviePhysicsClearancePreparing.ILink[],
  { a, b, common }: IClearancePair,
  first: Float64Array,
  last: Float64Array,
  moves: Float64Array,
  scratch: Float64Array,
): number {
  return boundPartTravel(links, a, common, first, last, moves, scratch) +
    boundPartTravel(links, b, common, first, last, moves, scratch);
}
