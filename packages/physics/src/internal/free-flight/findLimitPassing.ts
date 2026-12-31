import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IPassing } from "../influence/IPassing";
import { findPassing } from "../influence/findPassing";
import type { IFlightBody } from "./IFlightBody";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { STATE } from "./STATE";
import { boundRoot } from "./boundRoot";
import { writeRoot } from "./writeRoot";

/**
 * Find when a flying body first passes a limit, and how far it is proved that it does not before.
 *
 * Between two marks nothing changes its law, and the limit is bounded from how fast the root can go. Where the limit,
 * the movement or the shape has no bound, it is only read. Marks lie at most a picture apart, so that what stays
 * undecided is read as densely.
 *
 * @param way Movement of the centre of mass.
 * @param from First second, not before that of the movement.
 * @param to Last second, not behind that of the movement.
 */
export function findLimitPassing(
  body: IFlightBody,
  way: IFlightWay,
  { over, bound }: AutoMoviePhysicsInfluencePreparing.ILimit,
  from: number,
  to: number,
): IPassing {
  const own: Float64Array = new Float64Array(STATE);
  const root = (second: number): Float64Array => {
    way.read(second, own);
    return writeRoot(body, second, own, 1);
  };
  const { pace, knots } = way;
  const most: ((start: number, end: number) => number) | null = bound && pace && (body.boundCentre || body.stands(from, to))
    ? (start, end) => bound.most(start, end, root(start), boundRoot(body, pace(start, end), start, end))
    : null;
  const steps: number = Math.max(1, Math.ceil((to - from) / PICTURE));
  const marks: readonly number[] = [
    ...knots,
    ...(body.seconds ?? []),
    ...(bound?.knots ?? []),
    ...Array.from({ length: steps - 1 }, (_, step) => from + ((to - from) * (step + 1)) / steps),
  ].filter((second) => second > from && second < to).sort((a, b) => a - b);
  return findPassing((second) => over(second, root(second)), most, [from, ...marks, to]);
}
