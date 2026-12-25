import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import { FRAME } from "../influence/FRAME";
import { readMoveFrame } from "../influence/readMoveFrame";
import { standsWithin } from "../loose-simulation/standsWithin";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { STATE } from "./STATE";
import { holdRoot } from "./holdRoot";
import { readGap } from "./readGap";
import { readPassing } from "./readPassing";
import { writeRoot } from "./writeRoot";

/** Greatest number of halvings of one step. */
const HALVINGS: number = 50;

/**
 * Find the first touch of a body with a solid on its way, or where it comes out of it.
 *
 * Each step is as long as the gap lets both sides move without a touch, and at least as long as the body is
 * thick. So nothing is passed over, and a solid far away costs one step. The second of the touch is then
 * found by halving, up to the error of a distance.
 *
 * @param way Movement of the centre of mass.
 * @param held Gap that both had when they began within each other, else `null`. They touch then only once
 *   they were apart, or where the body goes deeper.
 * @param leaves Whether the end of an overlap is looked for.
 */
export function findMeeting(
  given: IFlightCase,
  way: IFlightWay,
  solid: number,
  from: number,
  to: number,
  held: number | null,
  leaves: boolean,
): IFlightTouch | null {
  const { body, links, solids, near, distance, thick } = given;
  const other: AutoMoviePhysicsFlight.ISolid = solids[solid];
  const state: Float64Array = new Float64Array(STATE);
  const frame: Float64Array = new Float64Array(FRAME);
  const sample = (second: number): IFlightTouch => {
    way.read(second, state);
    return readGap(
      given,
      holdRoot(writeRoot(body, second, state, 1), second),
      solid,
      second,
    );
  };
  const side: 1 | -1 = leaves ? -1 : 1;
  let parted: boolean = held === null;
  let floor: number = held === null ? 0 : Math.min(held, 0) - near;
  const room = ({ gap }: IFlightTouch): number => side * gap - floor;
  /** Whether both come nearer at a touch. */
  const closes = (
    { second, point, normal: [x, y, z] }: IFlightTouch,
  ): boolean => {
    way.read(second, state);
    const at: Float64Array = state.slice();
    const [a, b, c]: readonly number[] = [0, 1, 2].map(
      (axis) => point[axis] - state[axis],
    );
    at.set(point);
    at[7] += state[11] * c - state[12] * b;
    at[8] += state[12] * a - state[10] * c;
    at[9] += state[10] * b - state[11] * a;
    const [u, v, w] = readPassing(other, second, at);
    return side * (u * x + v * y + w * z) < 0;
  };

  const shape: Float64Array = new Float64Array(15);
  body.read(from, shape);
  const [x, y, z, radius] = links!.balls;
  const reach: number = radius +
    Math.sqrt((x - shape[0]) ** 2 + (y - shape[1]) ** 2 + (z - shape[2]) ** 2);
  // Both speeds change evenly, so each is greatest at an end.
  const pace: number = Math.max(
    ...[from, to].map((second) => {
      way.read(second, state);
      return Math.sqrt(state[7] ** 2 + state[8] ** 2 + state[9] ** 2)
        + reach * Math.sqrt(state[10] ** 2 + state[11] ** 2 + state[12] ** 2);
    }),
  );
  const stands: boolean = standsWithin(other, from, to);
  const passes = ({ second, point }: IFlightTouch): number => {
    if (stands) return pace;
    readMoveFrame(other, second, frame, 0);
    const lever: number = Math.sqrt(
      point.reduce((sum, one, axis) => sum + (one - frame[axis]) ** 2, 0),
    );
    return pace + Math.sqrt(frame[12] ** 2 + frame[13] ** 2 + frame[14] ** 2)
      + lever * Math.sqrt(frame[15] ** 2 + frame[16] ** 2 + frame[17] ** 2);
  };

  let last: IFlightTouch = sample(from);
  if (leaves && last.gap >= 0) return last;
  for (;;) {
    if (!parted && last.gap > near) [parted, floor] = [true, 0];
    if (last.second >= to) return null;
    const step: number = Math.max(room(last), thick) / passes(last);
    const next: IFlightTouch = sample(
      Math.min(to, last.second + (stands ? step : Math.min(step, PICTURE))),
    );
    if (room(next) > 0) {
      last = next;
      continue;
    }
    let inside: number = next.second;
    for (
      let count: number = 0;
      count < HALVINGS && !(room(last) <= distance && (leaves || closes(last)));
      ++count
    ) {
      const now: IFlightTouch = sample((last.second + inside) / 2);
      if (room(now) > 0) last = now;
      else inside = now.second;
    }
    return last;
  }
}
