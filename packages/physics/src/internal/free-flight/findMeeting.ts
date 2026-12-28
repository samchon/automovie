import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import { standsWithin } from "../loose-simulation/standsWithin";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { STATE } from "./STATE";
import { boundSolidStep } from "./boundSolidStep";
import { prepareFlightSweep } from "./prepareFlightSweep";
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
  sweep = prepareFlightSweep(given, way, from, to),
): IFlightTouch | null {
  const { body, links, solids, near, distance, thick } = given;
  const other: AutoMoviePhysicsFlight.ISolid = solids[solid];
  const state: Float64Array = new Float64Array(STATE);
  const { root, pace } = sweep.begin(state);
  const sample = (second: number, side: "left" | "right" = "right"): IFlightTouch => {
    way.read(second, state);
    return readGap(given, writeRoot(body, second, state, 1), solid, second, side);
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

  const stands: boolean = standsWithin(other, from, to);
  let last = readGap(given, root, solid, from);
  const pending: IFlightTouch[] = [];
  if (leaves && last.gap >= 0) return last;
  for (;;) {
    if (!parted && last.gap > near) [parted, floor] = [true, 0];
    if (last.second >= to) return null;
    const motion = stands ? null : boundSolidStep(
      other, links!.balls, 4 * (solid + 1), last.second, Math.min(to, last.second + PICTURE),
    );
    const speed = pace + (motion?.speed ?? 0);
    const step = speed === 0 ? Infinity : Math.max(room(last), thick) / speed;
    const end = Math.min(motion?.end ?? to, last.second + step);
    if (!(end > last.second) || !Number.isFinite(speed)) {
      given.report.tell(
        "undecided", last.second, "a finite travel bound",
        "The contact search could not bound the next movement of the solid.",
        "Split the movement at a regular pose with a nonzero quaternion.",
      );
      return null;
    }
    const knot = motion?.knot && end === motion.end;
    let next = sample(end, knot || end === to ? "left" : "right");
    // A missed overlap and return before an inside endpoint also costs two
    // extra depths of travel. Visit the earlier half first and keep each
    // sampled upper endpoint until the preceding interval is proved clear.
    for (;;) {
      while ((next.second - last.second) * speed >
        room(last) + Math.abs(room(next)) + 2 * distance) {
        const middle = last.second + (next.second - last.second) / 2;
        if (middle <= last.second || middle >= next.second) break;
        pending.push(next);
        next = sample(middle);
      }
      if (room(next) <= 0) break;
      last = next;
      if (!parted && last.gap > near) [parted, floor] = [true, 0];
      const later = pending.pop();
      if (!later) break;
      next = later;
    }
    if (room(next) > 0) {
      if (knot || end === to) {
        last = sample(end);
        if (room(last) <= 0) return last;
      }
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
