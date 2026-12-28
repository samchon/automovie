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

/**
 * Find the first touch of a body with a solid on its way, or where it comes out of it.
 *
 * Propose a step by the gap and body thickness. A grazing overlap can be
 * shorter than that step. Reject the interval only if its two endpoint gaps
 * and the speed bound exclude a penetration deeper than the slack.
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
  /** Whether both come nearer at a touch (`state` already holds `way.read(second, state)`). */
  const closes = (
    { second, point, normal: [x, y, z] }: IFlightTouch,
  ): boolean => {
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
  const dxReach: number = x - shape[0];
  const dyReach: number = y - shape[1];
  const dzReach: number = z - shape[2];
  const reach: number = radius +
    Math.sqrt(dxReach * dxReach + dyReach * dyReach + dzReach * dzReach);
  // Both speeds change evenly, so each is greatest at an end.
  const pace: number = Math.max(
    ...[from, to].map((second) => {
      way.read(second, state);
      return Math.sqrt(state[7] * state[7] + state[8] * state[8] + state[9] * state[9])
        + reach * Math.sqrt(state[10] * state[10] + state[11] * state[11] + state[12] * state[12]);
    }),
  );
  const stands: boolean = standsWithin(other, from, to);
  const passes = ({ second, point }: IFlightTouch): number => {
    if (stands) return pace;
    readMoveFrame(other, second, frame, 0);
    const lever: number = Math.sqrt(
      point.reduce((sum, one, axis) => {
        const diff: number = one - frame[axis];
        return sum + diff * diff;
      }, 0),
    );
    return pace + Math.sqrt(frame[12] * frame[12] + frame[13] * frame[13] + frame[14] * frame[14])
      + lever * Math.sqrt(frame[15] * frame[15] + frame[16] * frame[16] + frame[17] * frame[17]);
  };

  let last: IFlightTouch = sample(from);
  if (leaves && last.gap >= 0) return last;
  for (;;) {
    if (!parted && last.gap > near) [parted, floor] = [true, 0];
    if (last.second >= to) return null;
    const speed = passes(last);
    const step = Math.max(room(last), thick) / speed;
    let next = sample(Math.min(to, last.second + (stands ? step : Math.min(step, PICTURE))));
    // The distance is Lipschitz in the relative travel. A missed negative
    // minimum between two positive samples is no deeper than (travel-a-b)/2.
    while (room(next) > 0 && (next.second - last.second) * speed >
      room(last) + room(next) + 2 * distance) {
      const middle = last.second + (next.second - last.second) / 2;
      if (middle <= last.second || middle >= next.second) break;
      next = sample(middle);
    }
    if (room(next) > 0) {
      last = next;
      continue;
    }
    let inside: number = next.second;
    let fLow: number = room(last);
    let gLow: number = fLow;
    let gHigh: number = room(next);
    if (!leaves) way.read(last.second, state);
    let closing: boolean = leaves || closes(last);
    let keptSide: -1 | 0 | 1 = 0;
    let sameSide: number = 0;
    // Refine to `1e-9 * distance` (2-4 Illinois secant steps on smooth arcs) so contact-time
    // energy balance near the `distance` settling boundary stays scale-invariant and drift-free.
    const stopGap: number = 1e-9 * distance;
    for (
      let count: number = 0;
      count < HALVINGS && (fLow > stopGap || !closing);
      ++count
    ) {
      const span: number = inside - last.second;
      if (span <= 0) break;
      const mid: number = last.second + 0.5 * span;
      if (mid <= last.second || mid >= inside) break;
      // Safeguarded Illinois secant aims directly at the zero crossing once `last` is on the closing side;
      // bisect while `!closing` (non-monotone rise-then-fall) or after two stalled same-side steps.
      let probe: number = mid;
      if (closing && sameSide < 2) {
        const denom: number = gLow - gHigh;
        if (denom > 0 && gLow > 0 && gHigh <= 0) {
          const candidate: number = last.second + (span * gLow) / denom;
          if (candidate > last.second && candidate < inside)
            probe = candidate;
        }
      }
      const now: IFlightTouch = sample(probe);
      const fNow: number = room(now);
      if (fNow > 0) {
        last = now;
        fLow = fNow;
        gLow = fNow;
        closing = leaves || closes(last);
        if (keptSide === 1) {
          gHigh *= 0.5;
          ++sameSide;
        } else {
          sameSide = 0;
        }
        keptSide = 1;
      } else {
        inside = now.second;
        gHigh = fNow;
        if (keptSide === -1) {
          gLow *= 0.5;
          ++sameSide;
        } else {
          sameSide = 0;
        }
        keptSide = -1;
      }
    }
    return last;
  }
}

/** Greatest number of halvings of one step. */
const HALVINGS: number = 50;
