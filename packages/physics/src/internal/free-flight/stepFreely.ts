import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { keepsForces } from "./keepsForces";
import { prepareArc } from "./prepareArc";
import { readPull } from "./readPull";
import { tellStiff } from "./tellStiff";

/** Share of a step below which what is left before a mark is taken along. */
const REST: number = 1 / 1024;

/**
 * Move a body that meets nothing for one step.
 *
 * Under its weight alone the step is the whole time, as one parabola. Forces that depend on place, speed or time
 * are followed from picture to picture, or in the shorter steps that the case asks for, and up to each second at which
 * they jump.
 *
 * @param state About the centre of mass at the begin.
 */
export function stepFreely(
  given: Pick<IFlightCase, "body" | "mass" | "gravity" | "outside" | "sway" | "work"> &
    Partial<Pick<IFlightCase, "report" | "fineness">>,
  state: Float64Array,
  start: number,
  room: number,
): IFlightWay {
  const { outside, sway, report, fineness = 1 } = given;
  // fallFreely has already split the movement at every push.
  const free = outside?.freeFrom !== undefined && start >= outside.freeFrom;
  const duration = room - start;
  const picture = fineness * PICTURE;
  // An even field can remain after the last changing force. A load
  // on only some links may still turn the body, so check its moment
  // along the proposed arc before omitting the intermediate steps.
  if (outside && !free && duration > picture && given.body.firm && outside.changes &&
      (outside.even || (outside.evenFrom !== undefined && start >= outside.evenFrom))) {
    const { pull, twist, stiffError } = readPull(given, state, start, duration, duration);
    if (stiffError === 0 && twist.every((value) => value === 0)) {
      const whole = prepareArc({ state, start, end: room, pull, twist, sway });
      if (keepsForces(given, whole)) return whole;
    }
  }
  const { length, pull, twist, stiffError } = readPull(
    free ? { ...given, outside: null } : given,
    state,
    start,
    outside && !free ? Math.min(picture, duration) : duration,
  );
  if (report) tellStiff(report, start, length, stiffError);
  return prepareArc({
    state,
    start,
    end: room - start - length < REST * length ? room : start + length,
    pull,
    twist,
    sway,
  });
}
