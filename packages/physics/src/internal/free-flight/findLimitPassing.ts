import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IPassing } from "../influence/IPassing";
import { findPassing } from "../influence/findPassing";
import type { IFlightBody } from "./IFlightBody";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { afterKnot } from "./afterKnot";
import { boundRoot } from "./boundRoot";
import { prepareLimitRoot } from "./prepareLimitRoot";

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
  root = prepareLimitRoot(body, way, from, to),
): IPassing {
  const { pace, knots } = way;
  const most: ((start: number, end: number) => number) | null = bound && pace && (body.boundCentre || body.stands(from, to))
    ? (start, end) => bound.most(start, end, root(start), boundRoot(body, pace(start, end), start, end))
    : null;
  const steps: number = Math.max(1, Math.ceil((to - from) / PICTURE));
  const marks: number[] = [from];
  for (const list of [knots, body.seconds, bound?.knots]) {
    if (!list) continue;
    for (let i = afterKnot(list, from); i < list.length && list[i]! < to; ++i)
      marks.push(list[i]!);
  }
  const value = (second: number): number => over(second, root(second));
  // The bound excludes the right endpoint. A tie can part exactly there.
  if (steps > 1 && marks.length === 1 && most && most(from, to) <= 0)
    return { second: value(to) > 0 ? to : null, open: null };
  for (let i = 1; i < steps; ++i) marks.push(from + ((to - from) * i) / steps);
  if (marks.length > steps) marks.sort((a, b) => a - b);
  marks.push(to);
  return findPassing(value, most, marks);
}
