import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanCustody } from "./IHumanCustody";
import type { ReadHumanCustody as Read } from "./ReadHumanCustody";
import { selectHumanCustody } from "./selectHumanCustody";

/**
 * Select a prop's displayed grip, second hand, rest and flight cutoff at a film
 * second once from its sorted grip spans (`HumanPerformanceHold`): the latest
 * grip still holding carries it, a performer's other hand on a prop that
 * performer already holds steadies it, and with none holding, the one released
 * last left it.
 * Parameter grips: The prop's grip spans, sorted.
 * Returns: Of a film second, and whether a socket grip closing exactly at it
 * takes the prop, as a supplied pose used for aiming may, and whether a hand
 * closing exactly at it does, as one that ends a flight does, the carriers and
 * the last closure before the second.
 */
export function prepareSelectHumanCustody(
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
): Read {
  return (
    t: number,
    takeSocket: boolean,
    takeHand?: boolean,
  ): IHumanCustody => selectHumanCustody(grips, t, takeSocket, takeHand);
}
