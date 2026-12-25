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
  given: Pick<IFlightCase, "body" | "mass" | "gravity" | "outside" | "sway"> &
    Partial<Pick<IFlightCase, "report">>,
  state: Float64Array,
  start: number,
  end: number,
): IFlightWay {
  const { outside, sway, report } = given;
  const room: number = outside
    ? Math.min(end, outside.jumps.find((jump) => jump > start) ?? end)
    : end;
  const { length, pull, twist, stiffError } = readPull(
    given,
    state,
    start,
    outside ? Math.min(PICTURE, room - start) : room - start,
  );
  if (stiffError > 0 && report && report.once("stiff"))
    report.tell(
      "undecided",
      stiffError,
      "an external force whose spatial stiffness settles within the minimum flight step",
      `At second ${start.toPrecision(4)}, the external force exceeded the stiffness step bound by ${stiffError.toPrecision(4)} m even at the minimum step (${length.toPrecision(4)} s); the step was accepted with that residual.`,
      "Soften the external force gradient or simulate the body with AutoMoviePhysicsLooseSimulation.",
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
