import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { prepareArc } from "./prepareArc";
import { readPull } from "./readPull";

/** Share of a step below which what is left before a mark is taken along. */
const REST: number = 1 / 1024;

/**
 * Move a body that meets nothing for one step.
 *
 * Under its weight alone the step is the whole time, as one parabola. Forces that depend on place, speed or time
 * are followed from picture to picture and up to each second at which they jump.
 *
 * @param state About the centre of mass at the begin.
 */
export function stepFreely(
  given: Pick<IFlightCase, "body" | "mass" | "gravity" | "outside" | "sway">,
  state: Float64Array,
  start: number,
  end: number,
): IFlightWay {
  const { outside, sway } = given;
  const room: number = outside
    ? Math.min(end, outside.jumps.find((jump) => jump > start) ?? end)
    : end;
  const { length, pull, twist } = readPull(
    given,
    state,
    start,
    outside ? Math.min(PICTURE, room - start) : room - start,
  );
  return prepareArc({
    state,
    start,
    end: room - start - length < REST * length ? room : start + length,
    pull,
    twist,
    sway,
  });
}
