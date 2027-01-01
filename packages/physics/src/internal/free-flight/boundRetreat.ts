import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

import { lowerSum } from "../clearance/lowerSum";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightSpan } from "./IFlightSpan";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { afterKnot } from "./afterKnot";
import { boundPass } from "./boundPass";
import { boundPrincipal } from "./boundPrincipal";
import { driveBall } from "./driveBall";
import { finalPull } from "./finalPull";
import { prepareArc } from "./prepareArc";
import { upperTotal } from "./upperTotal";

/**
 * Exclude a closer approach after the target stops. Bound a separating
 * coordinate throughout the remaining search or check the entire gravity
 * arc where the reader proves that all other loads vanish.
 */
export function boundRetreat(
  given: IFlightCase,
  target: IAutoMovieStagedCurve,
  { way, to, apart }: Pick<IFlightSpan, "way" | "to" | "apart">,
  until: number,
  distance: number,
  witness?: number,
): boolean {
  if (!given.body.firm || !given.outside) return false;
  const shape = new Float64Array(15);
  given.body.read(to, shape);
  if (shape[0] || shape[1] || shape[2]) return false;
  const state = new Float64Array(STATE);
  way.read(to, state, "left");
  const at = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(target, to, "right", at);
  const { outside, gravity, mass } = given;
  if (until === Infinity) {
    // The last retained state precedes any push at this exact second.
    // Its speed enclosure cannot silently include that impulse.
    if (outside.pushes.some((push) => push.second >= to)) return false;
    const tail = finalPull(given, to);
    if (tail) {
      for (const [k, pull] of [tail.x, tail.y, tail.z].entries()) {
        const x = state[k]!, y = at[k]!, sign = x > y ? 1 : -1;
        const room = upperTotal(distance, given.near, apart.place, upperProduct(4 * SPARE, Math.abs(x) + Math.abs(y)));
        if (Math.abs(x - y) > room && sign * state[7 + k]! >= apart.speed && sign * pull >= 0) return true;
      }
      return false;
    }
  }
  if (outside.dissipative && !outside.pushes.length && !outside.limits.length) {
    // At zero component speed drag vanishes. If gravity still points
    // outward after buoyancy, this velocity component cannot turn inward,
    // including when immersion or the drag law ends.
    const weight = mass * Math.hypot(gravity.x, gravity.y, gravity.z);
    const lift = outside.buoyancy ?? 0;
    const field = outside.buoyancyGravity;
    const lighter = field && field.x === gravity.x && field.y === gravity.y && field.z === gravity.z &&
      lift < weight * (1 - SPARE);
    for (const [k, pull] of [gravity.x, gravity.y, gravity.z].entries()) {
      const x = state[k]!, y = at[k]!, sign = x > y ? 1 : -1;
      if (sign * pull < 0) continue;
      // Even a large lift cannot reverse a component perpendicular
      // to its field, or one on which lift already points outwards.
      if (lift > 0 && !lighter && (!field || sign * [field.x, field.y, field.z][k]! > 0)) continue;
      const room = upperTotal(distance, given.near, apart.place, upperProduct(4 * SPARE, Math.abs(x) + Math.abs(y)));
      if (Math.abs(x - y) > room && sign * state[7 + k]! >= apart.speed) return true;
    }
    return false;
  }
  if (until === Infinity || !(until > to)) return false;
  const h = upperSum(until, -to);
  if (witness !== undefined && given.time && silent(outside, to, until, state)) {
    const free = prepareArc({
      state, start: to, end: until,
      pull: [gravity.x, gravity.y, gravity.z], twist: [0, 0, 0],
    });
    // With identical accelerations the centre error grows at most
    // linearly from the last retained position and velocity errors.
    const place = upperSum(apart.place, upperProduct(h, apart.speed));
    if (boundPass({ way: free, from: to, to: until, apart: { ...apart, place } },
      given.body, target, witness, given.time, given.near, distance)) return true;
  }
  if (given.sway?.some((x) => x !== 0)) return false;
  // Only the magnitude of angular acceleration enters the variation
  // width. The least principal inertia works in every attitude.
  const { least: inertia } = boundPrincipal(shape.subarray(6, 12));
  if (!(inertia > 0)) return false;
  const straight = prepareArc({ state, start: to, end: until, pull: [0, 0, 0], twist: [0, 0, 0] });
  const drive = driveBall(given, inertia, given.outside, straight, to, until);
  if (!drive) return false;
  const { pulling, twisting, pulls } = drive;
  // driveBall includes gravity and the remainder in the zeroth pull.
  const force = pulling.terms[0]!;
  const speed = upperSum(apart.speed, upperProduct(h, 2 * force));
  const turning = upperSum(apart.turning, upperProduct(h, 2 * upperSum(twisting.terms[0]!, twisting.rest)));
  const by = drive.vary({
    place: upperSum(apart.place, upperProduct(h, speed)), speed,
    turn: Math.PI + SPARE, turning,
  });
  // The variation must fit the same speed envelopes used to obtain it.
  if (!(by.pull <= force && by.twist <= upperSum(twisting.terms[0]!, twisting.rest) &&
      speed < Infinity && turning < Infinity)) return false;
  const bend = upperTotal(by.pull, 2 * pulling.rest, upperProduct(SPARE, pulling.terms[0]!),
    upperProduct(upperProduct(h, h), pulling.terms[2]!) / 4);
  for (let k = 0; k < 3; ++k) {
    const x = state[k]!, y = at[k]!, sign = x > y ? 1 : -1;
    const room = upperTotal(distance, given.near, apart.place, upperProduct(4 * SPARE, Math.abs(x) + Math.abs(y)));
    if (Math.abs(x - y) <= room) continue;
    const least = lowerSum(Math.min(sign * pulls[0][k]!, sign * pulls[1][k]!), -bend);
    const loss = upperProduct(h, Math.max(0, -least));
    if (sign * state[7 + k]! > upperSum(apart.speed, loss)) return true;
  }
  return false;
}

/** A zero load on one stationary state and zero variation over every state suffice. */
function silent(
  outside: NonNullable<IFlightCase["outside"]>,
  from: number,
  to: number,
  state: Float64Array,
): boolean {
  const { changes, varies } = outside.enclosure ?? outside;
  if (!changes || !varies || outside.limits.length || outside.pushes.some((push) => push.second >= from && push.second < to))
    return false;
  for (const { knots } of [changes, varies])
    if ((knots[afterKnot(knots, from)] ?? Infinity) < to) return false;
  const still = state.slice();
  still.fill(0, 7);
  // A nonzero load at the start already rules out silence. Leave the
  // interval projection to the moving trajectory in that case.
  const load = new Float64Array(6);
  outside.read(from, still, load);
  if (load.some((value) => value !== 0)) return false;
  const { force, moment } = changes.read(from, to, still, still, { place: [0], turn: [0] });
  if (force.terms[0] !== 0 || force.rest !== 0 || moment.terms[0] !== 0 || moment.rest !== 0) return false;
  const gap = varies.read(from, to, still,
    { speed: 0, turning: 0, acceleration: 0, twist: 0 },
    { place: Infinity, turn: Infinity, speed: Infinity, turning: Infinity });
  return gap.force === 0 && gap.moment === 0;
}
