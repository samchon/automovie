import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { ILengthRates } from "./ILengthRates";
import type { IRange } from "./IRange";
import type { IRates } from "./IRates";
import type { ITieWay } from "./ITieWay";
import { addRates } from "./addRates";
import { boundCurveRates } from "./boundCurveRates";
import { boundWay } from "./boundWay";
import { lengthRates } from "./lengthRates";
import { multiplyRates } from "./multiplyRates";
import { pickRates } from "./pickRates";
import { powerRates } from "./powerRates";
import { rangeBetween } from "./rangeBetween";
import { rateOfRates } from "./rateOfRates";
import { readSize } from "./readSize";
import { restRates } from "./restRates";
import { scaleRates } from "./scaleRates";
import { stillRates } from "./stillRates";

/**
 * Bound how fast the pull of a tie of size 1 and the directions of its parts can change over a time.
 *
 * With the way `w` and the length `l` the pull is `stretch (w / l - 1) + damping (w / l)'` while both the strain and that are
 * above 0, and nothing else. Where the tie may do both within the time, one of them is taken with what it differs from the other.
 *
 * @param begun The tie at the begin.
 * @param ended The same at the end.
 * @param places How fast each of its points goes.
 * @param from Second of the begin.
 * @param to That of the end.
 */
export function tieRates(
  { length, stretch, damping }: AutoMoviePhysicsInfluencePreparing.ILaw.ITie,
  begun: ITieWay,
  ended: ITieWay,
  places: readonly IRates[],
  from: number,
  to: number,
): {
  /** The pull, newtons. */
  readonly pull: IRates;

  /** The direction of each part. */
  readonly directions: readonly IRates[];
} {
  const seconds: number = to - from;
  const parts: readonly ILengthRates[] = places.slice(1).map((place, part) => boundWay(
    [begun.points[part]!, begun.points[part + 1]!],
    [ended.points[part]!, ended.points[part + 1]!],
    places[part]!,
    place,
    seconds,
  ));
  const own: IRates = boundCurveRates(length, from, to);
  const { least } = rangeBetween(readSize(length, from), readSize(length, to), own, seconds);
  const way: IRates = parts.reduce((sum, part) => addRates(sum, lengthRates(part, seconds)), stillRates(0));
  const share: IRates = multiplyRates(way, powerRates(own, Math.max(0, least), -1));
  /** The strain differs from the share by 1 alone. */
  const strains: IRange = rangeBetween(begun.strain, ended.strain, share, seconds);
  const directions: readonly IRates[] = parts.map((part) => {
    const { terms: [size, ...rates], rest }: IRates = multiplyRates(part.vector, powerRates(part.square, part.least * part.least, -1 / 2));
    return { terms: [Math.min(size!, 1), ...rates], rest };
  });
  if (strains.greatest <= 0) return { pull: stillRates(0), directions };

  const speed: IRates = damping > 0 ? scaleRates(rateOfRates(share), damping) : stillRates(0);
  const stretched: IRates = scaleRates(
    { terms: [Math.max(-strains.least, strains.greatest), ...share.terms.slice(1)], rest: share.rest },
    stretch,
  );
  const tension: IRates = addRates(stretched, speed);
  const tensions: IRange = rangeBetween(begun.tension, ended.tension, tension, seconds);
  if (strains.least >= 0 && tensions.least >= 0) return { pull: tension, directions };
  return {
    pull: pickRates(
      seconds,
      // Slack, it may still be damped or strained where its law gives nothing.
      restRates(tension, Math.max(
        -tensions.least,
        strains.least < 0 ? stretch * -strains.least + speed.terms[0]! + speed.rest : 0,
      )),
      restRates(stillRates(0), tensions.greatest),
    ),
    directions,
  };
}
