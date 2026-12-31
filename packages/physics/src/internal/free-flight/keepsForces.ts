import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { STATE } from "./STATE";
import { afterKnot } from "./afterKnot";
import { boundRoot } from "./boundRoot";
import { writeRoot } from "./writeRoot";

/**
 * Whether the forces are proved to stay the same along a movement, so that its one constant pull is no approximation.
 *
 * A step takes the pull that is read at both of its ends. Where the forces do not change along the way to which that
 * leads, this way obeys them, and no other one from the same begin does. So nothing has to be known of how a force differs
 * between two states. That holds where nothing acts, and for a constant force at the centre of mass. A constant force beside it is
 * admitted while the body does not turn, since its lever turns with the body.
 *
 * `false` does not say that a force changes. The bound of a change may be missing, or above 0 for a force that stays.
 *
 * @param way One step without a jump of a force inside.
 */
export function keepsForces(
  { body, outside }: Pick<IFlightCase, "body" | "outside">,
  way: Pick<IFlightWay, "start" | "end" | "read" | "pace">,
): boolean {
  if (!outside) return true;
  const { changes } = outside;
  if (!changes || !way.pace) return false;
  const { start, end } = way;
  const stands: boolean = body.stands(start, end);
  const shape: Float64Array = new Float64Array(15);
  body.read(start, shape);
  const isCentred: boolean = stands && shape[0] === 0 && shape[1] === 0 && shape[2] === 0;
  const { knots } = changes;
  const first = new Float64Array(STATE), last = new Float64Array(STATE);
  let from: number = start;
  for (let index = afterKnot(knots, start); ; ++index) {
    const mark = Math.min(knots[index] ?? end, end);
    if (mark <= from && mark < end) continue;
    // The law of a mark belongs to what lies behind it.
    const to: number = Math.max(from, AutoMovieGeometryMath.adjacentFloat64(mark, false));
    way.read(from, first, "right");
    way.read(to, last, "left");
    const isTurning: boolean = [first, last].some((state) => state[10] !== 0 || state[11] !== 0 || state[12] !== 0);
    // What moves inside of the body has no bound here. That leaves only the time in which nothing acts.
    const { speed, turning }: Pick<AutoMoviePhysicsInfluencePreparing.IPace, "speed" | "turning"> = stands
      ? boundRoot(body, way.pace(from, to), from, to)
      : { speed: Infinity, turning: Infinity };
    const { force, moment }: AutoMoviePhysicsInfluencePreparing.IWrenchChange = changes.read(
      from,
      to,
      writeRoot(body, from, first, 1),
      writeRoot(body, to, last, 1),
      { place: [speed], turn: [turning] },
    );
    const isNone = ({ terms, rest }: AutoMoviePhysicsInfluencePreparing.IChange): boolean => terms[0] === 0 && rest === 0;
    const isStill = ({ terms, rest }: AutoMoviePhysicsInfluencePreparing.IChange): boolean => terms[1] === 0 && rest === 0;
    const isIdle: boolean = isNone(force) && isNone(moment);
    if (!isIdle && !(stands && isStill(force) && isStill(moment) && (isTurning ? isCentred && isNone(moment) : true)))
      return false;
    if (index >= knots.length || mark === end) return true;
    from = mark;
  }
}
