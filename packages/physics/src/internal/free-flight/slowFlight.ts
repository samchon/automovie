import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { prepareArc } from "./prepareArc";
import { readPassing } from "./readPassing";
import { readPull } from "./readPull";

/**
 * Move a body for one step through the solids that slow it, or tell that one of them holds it.
 *
 * Each pushes against the speed of the centre of mass through it with its whole resistance, at that centre. So
 * the turning goes on, and the step ends where the body comes to a stop. There it is held when nothing pulls it
 * harder than the resistance.
 *
 * @param passed Numbers of the solids that it overlaps.
 * @param still Speed against them below which it stands, metres per second.
 * @returns The movement, or the number of the solid that holds it.
 */
export function slowFlight(
  given: IFlightCase,
  passed: ReadonlySet<number>,
  state: Float64Array,
  start: number,
  end: number,
  still: number,
): IFlightWay | number {
  const { mass, solids, sway } = given;
  const { length, pull, twist } = readPull(
    given,
    state,
    start,
    Math.min(PICTURE, end - start),
  );
  const drawn: number = size(pull);
  let own: readonly number[] = pull;
  let to: number = start + length;
  // Each stop depends on the total pull. Keep the relative velocities
  // for overlapping solids so each frame is read only once.
  const moving: [readonly number[], number][] | null = passed.size > 1 ? [] : null;
  const limit = (speed: readonly number[], pace: number): void => {
    const loss = -(own[0] * speed[0] + own[1] * speed[1] + own[2] * speed[2]) / pace;
    if (loss > 0) to = Math.min(to, start + pace / loss);
  };
  for (const solid of passed) {
    const speed: readonly number[] = readPassing(solids[solid], start, state);
    const pace: number = size(speed);
    const slows: number = solids[solid].resists! / mass;
    if (pace <= still) {
      if (drawn <= slows) return solid;
      own = own.map((one) => one * (1 - slows / drawn));
      continue;
    }
    own = own.map((one, axis) => one - (slows * speed[axis]) / pace);
    if (moving) moving.push([speed, pace]);
    else limit(speed, pace);
  }
  if (moving) for (const [speed, pace] of moving) limit(speed, pace);
  return prepareArc({
    state,
    start,
    end: to,
    pull: [own[0], own[1], own[2]],
    twist,
    sway,
  });
}

function size(one: readonly number[]): number {
  return Math.sqrt(one.reduce((sum, value) => sum + value * value, 0));
}
