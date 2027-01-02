import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import { lowerSum } from "../clearance/lowerSum";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { standsWithin } from "../loose-simulation/standsWithin";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { boundSolidStep } from "./boundSolidStep";
import { prepareFlightSweep } from "./prepareFlightSweep";
import { readCarrierPull } from "./readCarrierPull";
import { readGap } from "./readGap";
import { readPassing } from "./readPassing";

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
 * @param clear Keep lower bounds of the gap on excluded intervals for a later comparison with the drift.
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
  clear?: (gap: number) => void,
): IFlightTouch | null {
  const { body, links, solids, near, distance, thick } = given;
  const other: AutoMoviePhysicsFlight.ISolid = solids[solid];
  const state: Float64Array = new Float64Array(STATE);
  const { root, pace } = sweep.begin(state);
  const sample = (second: number, side: "left" | "right" = "right"): IFlightTouch =>
    readGap(given, sweep.read(second, side, state), solid, second, side);
  const side: 1 | -1 = leaves ? -1 : 1;
  let parted: boolean = held === null;
  let floor: number = held === null ? 0 : Math.min(held, 0) - near;
  const room = ({ gap }: IFlightTouch): number => side * gap - floor;
  /** The least distance between a touch and the limit, on whichever side of it the certified gap lies. */
  const least = ({ gap, lower = gap, upper = gap }: IFlightTouch): number =>
    leaves
      ? Math.max(0, lowerSum(-upper, -floor), lowerSum(lower, floor))
      : Math.max(0, lowerSum(lower, -floor), lowerSum(floor, -upper));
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

  const stands: boolean = standsWithin(other, from, to, "right");
  let last = readGap(given, root, solid, from);
  const pending: IFlightTouch[] = [];
  let minimum = to;
  if (leaves && last.gap >= 0) return last;
  // A closing root at the left endpoint needs no later penetration.
  // A retained contact must first separate, and a rebound is outgoing.
  if (!leaves && given.ball !== null && held === null && from < to &&
      last.lower === 0 && last.upper === 0 && closes(last))
    return last;
  const isConvexSolid: boolean =
    other.solid.kind === "box" ||
    other.solid.kind === "sphere" ||
    other.solid.kind === "capsule" ||
    other.solid.kind === "cylinder" ||
    other.solid.kind === "hull";
  const carrier = !leaves && given.ball !== null && sweep.centred &&
    isConvexSolid && !last.projected && way.pull && last.gap > 0
    ? stands ? STILL : readCarrierPull(given, other, from, to)
    : null;
  if (carrier && way.pull) {
    // The nearest plane supports the entire box. In the translating frame its gap
    // is cubic. Include both stationary points even if the endpoints are clear.
    const [x, y, z] = last.normal;
    const [px, py, pz] = way.pull;
    const [u, w, q] = stands ? state.subarray(7, 10) : readPassing(other, from, state);
    const [gx, gy, gz] = carrier.gain;
    const v = x * u! + y * w! + z * q!;
    const a = x * (px - gx) + y * (py - gy) + z * (pz - gz);
    const jerk = carrier.jerk;
    const j = jerk ? -(x * jerk[0] + y * jerk[1] + z * jerk[2]) : 0;
    const span = upperSum(to, -from);
    const t = a > 0 ? Math.max(0, Math.min(span, -v / a)) : span;
    const range = j === 0 ? null
      : AutoMovieGeometryCubicPieceOperations.cubicRange(Float64Array.of(0, v, a / 2, j / 6), 0, 0, span, 0);
    const change = range?.least ?? Math.min(0, t * (v + 0.5 * a * t));
    const speedSum = Math.abs(state[7]!) + Math.abs(state[8]!) + Math.abs(state[9]!) +
      Math.abs(u!) + Math.abs(w!) + Math.abs(q!);
    const accelSum = Math.abs(px) + Math.abs(py) + Math.abs(pz) +
      Math.abs(gx) + Math.abs(gy) + Math.abs(gz) + (jerk ? span * upperHypot3(...jerk) : 0);
    const blur = 4 * SPARE * span * (speedSum + span * accelSum);
    const d0: number = last.lower ?? last.gap;
    const gap: number = lowerSum(lowerSum(d0, change), -blur);
    if (gap > 0) {
      clear?.(gap);
      return null;
    }
    // For constant relative acceleration (j === 0), the supporting plane certifies
    // strict separation up to its earliest positive crossing root `tHit`, avoiding
    // dense subdivision across long parabolic arcs and high-restitution bounces.
    let planeRoot: number = 0;
    if (j === 0 && d0 > 0) {
      if (a < 0) {
        const disc: number = Math.sqrt(Math.max(0, v * v - 2 * a * d0));
        planeRoot = v >= 0 ? (v + disc) / -a : (2 * d0) / (-v + disc);
      } else if (a === 0 && v < 0) {
        planeRoot = -d0 / v;
      } else if (a > 0 && v < 0) {
        const rad: number = v * v - 2 * a * d0;
        if (rad >= 0) planeRoot = (2 * d0) / (-v + Math.sqrt(rad));
      }
    }
    if (planeRoot > 0 && planeRoot < span) {
      let tSafe: number = planeRoot * (1 - 1 / 1024);
      const blurRate: number = 4 * SPARE * (speedSum + tSafe * accelSum);
      const vEff: number = lowerSum(v, -blurRate);
      if (a > 0 && vEff < 0) tSafe = Math.min(tSafe, -vEff / a);
      const endBound: number = lowerSum(
        lowerSum(d0, tSafe * (v + 0.5 * a * tSafe)),
        -tSafe * blurRate,
      );
      const safeShape: boolean = a <= 0 || (vEff < 0 && tSafe <= -vEff / a);
      const advanceTo: number = from + tSafe;
      if (safeShape && endBound > 0 && advanceTo > from && advanceTo < to) {
        let apexParted: boolean = parted;
        if (!apexParted && v > 0 && a < 0) {
          const tApex: number = -v / a;
          if (tApex < tSafe) {
            const apexBound: number = lowerSum(
              d0 + (v * v) / (-2 * a),
              -tApex * blurRate,
            );
            if (apexBound > near) apexParted = true;
          }
        }
        const jumped: IFlightTouch = sample(advanceTo, "right");
        if (room(jumped) > 0 && (apexParted || jumped.gap > near)) {
          clear?.(Math.min(d0, endBound));
          last = jumped;
          if (!parted && (apexParted || last.gap > near)) [parted, floor] = [true, 0];
        }
      }
      minimum = Math.min(to, from + planeRoot);
    } else {
      // A shallow crossing can lie entirely between the ordinary speed cuts.
      // Keep the plane minimum as a sample and check the finite box there.
      minimum = Math.min(to, from + (range?.leastAt ?? t));
    }
  }
  const balls = links!.balls;
  const at = 4 * (solid + 1);
  const radius = stands
    ? 0
    : upperSum(balls[at + 3]!, upperHypot3(balls[at]!, balls[at + 1]!, balls[at + 2]!));
  const spinReach: number = given.ball !== null && sweep.centred ? 0 : sweep.reach;
  /** Local certified point-speed bound on `[a, b]` without extra `way.read` calls. */
  const arcSpeed = (a: number, b: number): number => {
    if (!body.firm || !way.pace || way.carry || way.extraSpeed) return pace;
    const local = way.pace(a, b);
    const pointSpeed: number = spinReach === 0
      ? local.speed
      : upperSum(local.speed, upperProduct(spinReach, local.turning));
    const bound: number = upperProduct(pointSpeed, 1 + SPARE);
    return Math.min(pace, bound);
  };
  for (;;) {
    if (!parted && last.gap > near) [parted, floor] = [true, 0];
    if (last.second >= to) return null;
    const ride = way.carry?.(last.second, to, sweep.reach);
    const until = ride?.end ?? to;
    const horizon: number = Math.min(until, last.second + PICTURE);
    const probeSpeed: number = upperSum(arcSpeed(last.second, horizon), ride?.speed ?? 0);
    const motion = stands ? null : boundSolidStep(
      other, last.second, horizon, radius,
      { point: last.point, diameter: 2 * sweep.reach, speed: probeSpeed },
    );
    const initialSpeed: number = upperSum(probeSpeed, motion?.speed ?? 0);
    const step = initialSpeed === 0 ? Infinity : Math.max(room(last), thick) / initialSpeed;
    const end = Math.min(motion?.end ?? until, last.second + step, minimum > last.second ? minimum : to);
    const bodySpeed: number = upperSum(arcSpeed(last.second, end), ride?.speed ?? 0);
    const speed: number = upperSum(bodySpeed, motion?.speed ?? 0);
    // Speed bounds can overflow to Infinity on degenerate rotations; report undecided if the step cannot advance.
    const advances: boolean = end > last.second && speed < Infinity;
    if (!advances) {
      clear?.(0);
      given.report.tell(
        "undecided", last.second, "a finite travel bound",
        "The contact search could not bound the next movement of the solid.",
        "Split the movement at a regular pose with a nonzero quaternion.",
      );
      return null;
    }
    const knot = (motion?.knot && end === motion.end) || (ride?.knot && end === ride.end);
    let next = sample(end, knot || end === to ? "left" : "right");
    // A missed overlap and return before an inside endpoint also costs two
    // extra depths of travel. Visit the earlier half first and keep each
    // sampled upper endpoint until the preceding interval is proved clear.
    for (;;) {
      let segSpeed: number = upperSum(
        upperSum(arcSpeed(last.second, next.second), ride?.speed ?? 0),
        motion?.speed ?? 0,
      );
      while (upperProduct(upperSum(next.second, -last.second), segSpeed) >
        lowerSum(lowerSum(least(last), least(next)), 2 * distance)) {
        const middle = last.second + (next.second - last.second) / 2;
        if (middle <= last.second || middle >= next.second) break;
        pending.push(next);
        next = sample(middle);
        segSpeed = upperSum(
          upperSum(arcSpeed(last.second, next.second), ride?.speed ?? 0),
          motion?.speed ?? 0,
        );
      }
      if (room(next) <= 0) break;
      if (clear) {
        // From an interior minimum to both ends the gap can gain at most the total travel.
        const travel: number = upperProduct(upperSum(next.second, -last.second), segSpeed);
        clear(lowerSum(lowerSum(last.lower ?? last.gap, next.lower ?? next.gap), -travel) / 2);
      }
      last = next;
      if (!parted && last.gap > near) [parted, floor] = [true, 0];
      const later = pending.pop();
      if (!later) break;
      next = later;
    }
    if (room(next) > 0) {
      if (knot || end === to) {
        last = sample(end);
        clear?.(last.lower ?? last.gap);
        if (room(last) <= 0) return last;
      }
      continue;
    }
    // A certified zero on a fixed solid is itself an admissible contact.
    // Returning the preceding positive gap instead shifts the reflected
    // trajectory even when the root is exactly representable. A tangency
    // or an interval that merely straddles zero still needs refinement.
    if (carrier === STILL && floor === 0 && next.lower === 0 && next.upper === 0) {
      way.read(next.second, state);
      if (closes(next)) return next;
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
      if (carrier === STILL && floor === 0 && now.lower === 0 && now.upper === 0 && closes(now))
        return now;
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

/** A fixed box has no acceleration or jerk. */
const STILL = { gain: [0, 0, 0] as const, jerk: null };
