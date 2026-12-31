import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperHypot3 } from "../clearance/upperHypot3";
import { SPARE } from "../free-flight/SPARE";
import type { IFrameRates } from "./IFrameRates";
import { sizeTimes } from "./sizeTimes";

/**
 * Take the stated rates of a root as those of a frame, each order that is left out as unknown.
 *
 * @param begin The state at the begin of the time.
 * @param seconds Its length.
 */
export function wayRates(
  begin: Float64Array,
  { place, turn }: AutoMoviePhysicsInfluencePreparing.IWay,
  seconds: number,
): IFrameRates {
  const fill = (first: number, rates: readonly number[]): readonly number[] =>
    Array.from({ length: ORDERS }, (_, order) => (order === 0 ? first : (rates[order - 1] ?? Infinity)));
  const reach: number = upperHypot3(begin[0]!, begin[1]!, begin[2]!) + sizeTimes(place[0] ?? Infinity, seconds);
  return {
    place: { terms: fill(reach * (1 + SPARE), place), rest: 0 },
    turn: { terms: fill(1 + SPARE, turn), rest: 0 },
  };
}

/** Orders that the rates of a law are formed with, as `stillRates` gives them. */
const ORDERS: number = 6;
