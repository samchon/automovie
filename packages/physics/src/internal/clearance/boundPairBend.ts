import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";
import type { IClearancePair } from "./IClearancePair";
import { boundPartBend } from "./boundPartBend";

/** Bound the accelerations of the points of both sides together, seen from the link that carries both. */
export function boundPairBend(
  links: readonly AutoMoviePhysicsClearancePreparing.ILink[],
  { a, b, common }: IClearancePair,
  first: Float64Array,
  last: Float64Array,
  moves: Float64Array,
  rates: Float64Array,
  scratch: Float64Array,
): number {
  return boundPartBend(links, a, common, first, last, moves, rates, scratch) +
    boundPartBend(links, b, common, first, last, moves, rates, scratch);
}
