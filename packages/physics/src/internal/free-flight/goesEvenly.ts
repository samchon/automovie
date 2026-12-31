import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { standsWithin } from "../loose-simulation/standsWithin";
import { readConstantVelocity } from "./readConstantVelocity";

/**
 * Whether a solid stands or slides on at one speed without turning.
 *
 * Forces and contacts obey the same law in its frame as in the world then.
 */
export function goesEvenly(
  { place, attitude }: AutoMoviePhysicsInfluencePreparing.IMove,
  start: number,
  end: number,
): boolean {
  return standsWithin(attitude, start, end, "right") &&
    (standsWithin(place, start, end, "right") || readConstantVelocity(place, start, end) !== null);
}
