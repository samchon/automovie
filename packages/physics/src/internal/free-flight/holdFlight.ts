import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { STATE } from "./STATE";
import { boundRoot } from "./boundRoot";
import { goesEvenly } from "./goesEvenly";
import { rideSolid } from "./rideSolid";
import { slowFlight } from "./slowFlight";
import { writeRoot } from "./writeRoot";

/**
 * Carry a body along with the solid that holds it by its resistance.
 *
 * Without other forces and with solids that keep their speed nothing changes, so one movement holds the whole time.
 * Else it holds up to the next second at which the solid or a force changes its law, where the resistance outweighs the
 * most that all of them could pull at the body until then. Where it does not, the same is asked for one picture. The
 * hold is read again at the end of each such time, and the movement ends where it gives way. A picture for which nothing
 * is proved is told.
 *
 * @param passed Numbers of the solids that it overlaps.
 * @param holder That of them which holds it.
 * @param still Speed against them below which it stands, metres per second.
 */
export function holdFlight(
  given: IFlightCase,
  passed: ReadonlySet<number>,
  holder: number,
  state: Float64Array,
  start: number,
  end: number,
  still: number,
): IFlightWay {
  const { report, solids, outside, mass, gravity, body } = given;
  const way: IFlightWay = rideSolid(solids[holder], state, start, end);
  const even: boolean = !outside && [...passed].every((solid) => goesEvenly(solids[solid], start, end));
  if (even) return way;
  // The holder alone keeps it wherever its resistance outweighs the weight, the others, the forces and its own gain in speed.
  let drawn: number = upperProduct(mass, upperHypot3(gravity.x, gravity.y, gravity.z));
  for (const solid of passed)
    if (solid !== holder) drawn = upperSum(drawn, solids[solid].resists!);
  const spare: number = lowerSum(solids[holder].resists!, -drawn);
  const own: Float64Array = new Float64Array(STATE);
  const size: AutoMoviePhysicsInfluencePreparing.ILimitBound | undefined = outside?.size;
  const isBounded: boolean = spare > 0 && (!outside || (size !== undefined && (body.boundCentre !== undefined || body.stands(start, end))));
  /** Whether the holder keeps the body from one second, at which it is held, up to a later one without a mark between. */
  const holds = (from: number, to: number): boolean => {
    const pace: AutoMoviePhysicsInfluencePreparing.IPace | undefined = isBounded ? way.pace?.(from, to) : undefined;
    if (!pace) return false;
    const gain: number = upperProduct(mass, pace.acceleration);
    if (gain > spare || !size) return gain <= spare;
    way.read(from, own);
    return upperSum(gain, size.most(from, to, writeRoot(body, from, own, 1), boundRoot(body, pace, from, to))) <= spare;
  };
  const marks: readonly number[] = [
    ...way.knots,
    ...(size && isBounded ? [...size.knots, ...(body.seconds ?? [])] : []),
    end,
  ].filter((second) => second > start && second <= end).sort((a, b) => a - b);
  let now: number = start;
  for (const mark of marks) {
    /** Whether the time up to the mark is still to be proved as a whole. */
    let isWhole: boolean = true;
    while (now < mark) {
      let next: number = mark;
      if (!isWhole || !holds(now, mark)) {
        next = Math.min(now + PICTURE, mark);
        const isProved: boolean = (!isWhole || next < mark) && holds(now, next);
        isWhole = false;
        if (!isProved && report.once("open hold"))
          report.tell(
            "undecided",
            [holder, now],
            "a resistance that is proved to hold the body between the seconds that are read",
            `From second ${now} on it is only read at each picture whether solid ${holder} holds the body by its resistance. The body might come loose and be held again between two of them.`,
            "Let the solid resist more than all that pulls at the body together, or move more evenly.",
            [],
            "warning",
          );
      }
      now = next;
      if (now >= end) return way;
      // The speed before a jump of the solid is that with which the body goes on.
      way.read(now, own, "left");
      if (slowFlight(given, passed, own, now, end, still) !== holder)
        return rideSolid(solids[holder], state, start, now);
    }
  }
  return way;
}
