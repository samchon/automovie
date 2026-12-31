import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { upperHypot3 } from "../clearance/upperHypot3";
import type { IFluidPull } from "./IFluidPull";
import type { ILengthRates } from "./ILengthRates";
import type { IPlaceRates } from "./IPlaceRates";
import type { IRateTime } from "./IRateTime";
import type { IRates } from "./IRates";
import { actsAt } from "./actsAt";
import { addRates } from "./addRates";
import { boundLength } from "./boundLength";
import { prepareFieldRates } from "./prepareFieldRates";
import { preparePull } from "./preparePull";
import { stillRates } from "./stillRates";

/**
 * Prepare how fast what pulls a fluid can change at places around a body, as {@link preparePull} reads it.
 *
 * @param until End of the time that is asked.
 * @returns The bound at a place around a link over a ball of a radius in metres, or `null` where nothing tells how fast a field
 *   goes.
 */
export function preparePullRates(
  gravity: IAutoMovieVector3,
  pulls: readonly IFluidPull[],
  until: number,
  bodies: readonly AutoMoviePhysicsInfluencePreparing.IBody[],
): ((time: IRateTime) => (link: number, place: IPlaceRates, ball: number) => ILengthRates) | null {
  const fields = pulls.map(({ law, during, links, read }) => ({ during, links, rates: prepareFieldRates(law, bodies, read) }));
  if (fields.some(({ rates }) => rates === null)) return null;
  const weight: IRates = stillRates(upperHypot3(gravity.x, gravity.y, gravity.z));
  // Both ends are asked in turn, and each reader keeps the frames of its own second.
  const [readFirst, readLast]: readonly ReturnType<typeof preparePull>[] = [
    preparePull(gravity, pulls, until),
    preparePull(gravity, pulls, until),
  ];
  return (time) => {
    const { from, to, seconds, begun, ended }: IRateTime = time;
    // Nothing begins or ends within the time.
    const acting = fields
      .filter(({ during }) => actsAt(during, from, until))
      .map(({ links, rates }) => ({ links, read: rates!(time) }));
    const first: ReturnType<ReturnType<typeof preparePull>> = readFirst!(from, begun);
    const last: ReturnType<ReturnType<typeof preparePull>> = readLast!(to, ended);
    return (link, place, ball) => boundLength(
      first(link, place.from, ball),
      last(link, place.to, ball),
      acting.reduce((sum, { links, read }) => (links.has(link) ? addRates(sum, read(place, ball)) : sum), weight),
      seconds,
    );
  };
}
