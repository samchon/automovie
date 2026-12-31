import { AutoMovieGeometrySurfaceGapOperations, AutoMovieGeometryVectorsOperations } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { listFrameSeconds } from "../influence/listFrameSeconds";
import { standsWithin } from "../loose-simulation/standsWithin";
import type { IDrift } from "./IDrift";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import { PROVED } from "./PROVED";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { TRIES } from "./TRIES";
import { WIDER } from "./WIDER";
import { driveCarrier } from "./driveCarrier";
import { holdsLimits } from "./holdsLimits";
import { joinsCarrier } from "./joinsCarrier";
import { placeOnSurface } from "./placeOnSurface";
import { prepareBrakeBound } from "./prepareBrakeBound";
import { readCarrierPull } from "./readCarrierPull";
import { readGap } from "./readGap";
import { readPassing } from "./readPassing";
import { upperTotal } from "./upperTotal";

/**
 * Bound a slide, roll or train of short rebounds on a translating convex support.
 *
 * In the translating frame the normal load per kilogram is -g·n - v·n'. On an offset convex surface
 * 0 <= v·n' <= K |v|². Rolling also needs the tangential force -i/(1+i) (P g - r σ n × n'),
 * where σ is the spin about the normal. An outside angular acceleration adds at most its size times
 * the radius inside the parentheses. Check that force against the least load throughout each step.
 * Write the relative velocity as w + s n and the centre as y + d n,
 * with y at contact and d the clearance. A normal impulse changes neither y nor w. Between impacts,
 * y' = w - d n' and w' = P g - n (w·n') - s n'. Bound d and s by the work in the normal direction.
 * The total normal impulse per mass is the change of s plus the integral of the inward acceleration
 * less the curvature term. Coulomb friction bounds the tangential impulse even if grip changes.
 */
export function boundRound(
  given: IFlightCase,
  solid: number,
  run: readonly IFlightWay[],
  since: number,
  outside: IFlightCase["outside"],
  before?: IDrift,
): { readonly gap: IDrift; readonly most: number } | null {
  const { ball: radius, mass, body, distance, angle } = given;
  const other = given.solids[solid]!;
  const { response } = other;
  if (!radius || !response || response === "sticks" || given.surfaces(solid) !== null) return null;
  const end = run[run.length - 1]!.end;
  let origin = since;
  let piece = readCarrierPull(given, other, since, end);
  const cuts = piece ? [] : listFrameSeconds(other.place, since, end).filter((at, i, all) =>
    at > since && at < end && at !== all[i - 1]);
  let cut = 0;
  if (!piece) {
    if (!cuts.length || !standsWithin(other.attitude, since, end, "right")) return null;
    piece = readCarrierPull(given, other, since, cuts[0]!);
    if (!piece) return null;
  }
  let even: readonly number[] = [piece.gravity.x, piece.gravity.y, piece.gravity.z];
  let constant = upperHypot3(piece.gravity.x, piece.gravity.y, piece.gravity.z);
  const rough: boolean = response.friction > 0;
  const ties = outside?.limits.filter(({ type }) => type === "parts");
  const surface = given.convex?.(solid);
  if (!surface) return null;
  const shape: Float64Array = new Float64Array(15);
  body.read(since, shape);
  const share: number = shape[6]! / (mass * radius * radius);
  if (share <= 0 || !given.equal) return null;
  const braking = prepareBrakeBound(response, other.rolling, mass, radius, share);
  const state: Float64Array = new Float64Array(STATE);
  const next: Float64Array = new Float64Array(STATE);
  const local = (own: Float64Array, second: number) =>
    placeOnSurface({ isGround: false }, other, second, { x: own[0]!, y: own[1]!, z: own[2]! });
  const first = run.find((way) => way.end >= since);
  if (!first) return null;
  first.read(since, state);
  const estimated = readGap(given, state, solid, since);
  const normal = estimated.normal;
  const speed = readPassing(other, since, state);
  const spin = state.subarray(10, 13);
  const slip = AutoMovieGeometryVectorsOperations.cross(spin, normal).map((one, axis) => speed[axis]! - radius * one);
  const blur: number = SPARE * (AutoMovieGeometryVectorsOperations.norm(speed) + radius * AutoMovieGeometryVectorsOperations.norm(spin));
  const outward = AutoMovieGeometryVectorsOperations.dot(speed, normal);
  const hops = response.restitution > 0 && (before !== undefined || outward > blur);
  if (!before && !hops && Math.abs(outward) > blur) return null;
  let rolls = rough && !before && !hops && AutoMovieGeometryVectorsOperations.norm(slip) <= blur;
  let place: number = Math.max(Math.abs(estimated.lower ?? estimated.gap), Math.abs(estimated.upper ?? estimated.gap));
  if (place > distance) return null;
  place = Math.max(place, before?.place ?? 0);
  let velocity: number = upperSum(blur, before?.speed ?? 0);
  let turning: number = upperSum(upperDiv(blur, radius), before?.turning ?? 0);
  let turn: number = before?.turn ?? 0;
  let most: number = 0;
  let start = local(state, since);
  let touch = estimated;
  // Contact cannot add energy in this frame. The energy norm grows at most
  // by the integral of the corresponding norm of the pull and angular acceleration.
  const lever: number = rough ? Math.sqrt(share) * radius * (1 + SPARE) : 0;
  if (rough && lever <= 0) return null;
  let energy: number = upperHypot3(
    upperSum(velocity, AutoMovieGeometryVectorsOperations.norm(speed)),
    upperProduct(lever, upperSum(turning, AutoMovieGeometryVectorsOperations.norm(spin))), 0,
  );
  let pressure = 0, pushed = 0, spunByFriction = 0;
  const initial = hops ? Math.max(0, upperSum(estimated.upper ?? estimated.gap, before?.place ?? 0)) : 0;
  let height = initial, rise = 0, vertical = 0, least = Infinity, greatest = 0;
  let loose = false;
  if (hops) {
    const room = lowerSum(radius, -place);
    if (room <= 0) return null;
    const tilt = upperSum(upperDiv(upperSum(place, start.blur), room), 4 * SPARE);
    rise = upperTotal(Math.abs(outward), velocity, upperProduct(energy, tilt));
    velocity = upperSum(velocity, rise);
    place = upperSum(place, initial);
  }
  for (const way of run) {
    if (!way.pace) return null;
    const from = Math.max(since, way.start);
    if (from >= way.end) continue;
    // A continuous velocity keeps the relative energy and normal speed at
    // the join. Carry both through it, including a hop straddling the knot.
    if (from === cuts[cut]) {
      if (!joinsCarrier(other.place, from)) return null;
      origin = from;
      piece = readCarrierPull(given, other, origin, cuts[++cut] ?? end);
      if (!piece) return null;
      even = [piece.gravity.x, piece.gravity.y, piece.gravity.z];
      constant = upperHypot3(piece.gravity.x, piece.gravity.y, piece.gravity.z);
    }
    if (way.end > (cuts[cut] ?? end)) return null;
    const carrier = piece;
    const h: number = upperSum(way.end, -from);
    const pace = way.pace(from, way.end);
    way.read(way.end, next, "left");
    const finish = local(next, way.end);
    let g = even;
    let weight = constant;
    let angular = 0;
    let change = 0;
    const gainAt = carrier.gain.map((one, axis) => one + (from - origin) * (carrier.jerk?.[axis] ?? 0));
    const carrierChange = carrier.jerk ? upperProduct(h, upperHypot3(...carrier.jerk)) : 0;
    if (outside || carrier.jerk) {
      if (outside?.pushes.some(({ second }) => second >= from && second <= way.end)) return null;
      const drive = driveCarrier(carrier, origin, shape[6]!, outside, way, from, way.end);
      if (!drive) return null;
      const { pulling, twisting } = drive;
      g = drive.pulls[0];
      weight = pulling.terms[0]!;
      angular = upperSum(twisting.terms[0]!, twisting.rest);
      // Starting on the surface with zero normal speed, each incoming speed
      // consumes at most the integral of the pull since the preceding impact.
      // The reaction during contact consumes that same budget on disjoint times.
      const acceleration = upperSum(AutoMovieGeometryVectorsOperations.norm(gainAt), carrierChange);
      let enclosed = false;
      for (let round = 0; round < TRIES; ++round) {
        // Impulses can change the normal speed at any instant but cannot increase the energy norm.
        const gain = upperProduct(h, upperHypot3(weight, upperProduct(lever, angular), 0));
        const reaction = upperProduct(upperSum(1, response.restitution), weight);
        const rub = upperProduct(response.friction, reaction);
        const brake = braking(weight);
        const dv = hops || loose
          ? upperTotal(energy, AutoMovieGeometryVectorsOperations.norm(readPassing(other, from, state)),
            gain, upperProduct(h, upperSum(acceleration, pace.acceleration)), way.extraSpeed?.(0) ?? 0)
          : upperTotal(velocity, pushed, upperProduct(h, upperTotal(
            acceleration, pace.acceleration, weight, reaction, rub, brake.speed,
          )));
        const dw = (hops || loose) && rough
          ? upperSum(pace.turning, upperDiv(upperSum(energy, gain), lever * (1 - 4 * SPARE)))
          : upperTotal(turning, spunByFriction, upperProduct(h, upperTotal(
            pace.twist, angular, brake.spin, upperDiv(rub, share * radius * (1 - SPARE)),
          )));
        const apart = {
          speed: dv, turning: dw,
          place: upperTotal(place, height, upperProduct(h, dv), start.blur, finish.blur),
          turn: upperTotal(turn, upperProduct(h, upperSum(dw, 2 * pace.turning)), SPARE),
        };
        const by = drive.vary(apart);
        const force = upperSum(pulling.terms[0]!, by.pull);
        const spin = upperTotal(twisting.terms[0]!, twisting.rest, by.twist);
        if (force === Infinity || spin === Infinity) return null;
        if (force <= weight && spin <= angular) {
          if (ties?.length && !holdsLimits(ties, { way, from, to: way.end, apart })) return null;
          change = upperTotal(upperProduct(h, pulling.terms[1]!), 2 * pulling.rest, by.pull);
          enclosed = true;
          break;
        }
        if (force > weight) weight = upperProduct(WIDER, force);
        if (spin > angular) angular = upperProduct(WIDER, spin);
      }
      if (!enclosed) return null;
    }
    energy = upperSum(energy, upperProduct(h, upperHypot3(weight, upperProduct(lever, angular), 0)));
    const fastest: number = energy * (1 + SPARE);
    // The actual centre starts near this end and can travel no farther than h times its greatest speed.
    const reach: number = upperTotal(place, height, upperProduct(h, fastest), start.blur, finish.blur);
    const features = AutoMovieGeometrySurfaceGapOperations.boundSurfaceGapCurvature(surface, start.point, start.point, reach);
    if (!features?.length) return null;
    let curvature: number = 0;
    for (const feature of features) {
      const k: number = feature.across;
      if (k === 0) continue;
      const offset: number = k === Infinity ? radius : lowerSum(radius, (1 - SPARE) / k);
      curvature = Math.max(curvature, upperDiv(1, offset));
    }
    const { normal: n } = touch;
    const inward: number = -AutoMovieGeometryVectorsOperations.dot(g, n);
    const depth: number = Math.max(0, -(touch.lower ?? touch.gap));
    const room: number = lowerSum(radius, -depth);
    if (room <= 0) return null;
    // Two points at least room away from a convex solid have normals at most their distance / room apart.
    const rate: number = upperProduct(curvature, fastest);
    const tilt: number = upperTotal(upperDiv(upperSum(place, start.blur), room), upperProduct(h, rate), 4 * SPARE);
    const normalError: number = upperSum(upperProduct(weight, tilt), change);
    const bend: number = upperProduct(fastest, rate);
    const load: number = lowerSum(inward, -upperSum(normalError, bend));
    if (hops && !loose) {
      least = Math.min(least, load);
      greatest = Math.max(greatest, weight);
    }
    if (load <= 0 || loose || (hops && upperProduct(upperProduct(response.restitution, response.restitution), greatest) > least)) {
      // In free motion |d''| <= |g| + K |v|². Support sets d' to zero
      // and a rebound cannot increase |d'|. After the first possible lift
      // keep this enclosure even if the load becomes positive again.
      if (!loose && hops && from === since) vertical = rise;
      loose = true;
      rolls = false;
      const gained = upperProduct(h, upperSum(weight, bend));
      height = upperSum(height, upperProduct(h, upperSum(vertical, gained / 2)));
      vertical = upperSum(vertical, gained);
    } else if (hops) {
      // A <= -d'' <= B. Falling from H gives s² <= 2 B H. The next rise stays within
      // H if e² B <= A. Widen A and B over the whole run so the induction starts at the first hop.
      height = upperSum(initial, upperDiv(upperProduct(rise, rise), 2 * least));
      vertical = upperProduct(1 + SPARE, Math.sqrt(upperProduct(2 * greatest, height)));
    }
    const along = g.map((one, axis) => one + inward * n[axis]!);
    // The patch opposes spin about n. Its torque cannot increase |σ|.
    // The continuous normal pressure on convex support is at most the pull.
    const brake = braking(weight);
    // Besides the external torque, r σ' = (n × v)·n'.
    const omega = state.subarray(10, 13);
    const twist: number = upperTotal(
      Math.abs(AutoMovieGeometryVectorsOperations.dot(omega, n)), turning, upperProduct(AutoMovieGeometryVectorsOperations.norm(omega), tilt), upperDiv(upperProduct(h, bend), radius),
      upperProduct(h, angular),
    );
    let fraction: number = rolls ? share / (1 + share) : 0;
    let rubError: number = upperProduct(fraction, upperSum(normalError, upperProduct(radius, upperSum(angular, upperProduct(twist, rate)))));
    if (rolls && upperTotal(upperProduct(fraction, AutoMovieGeometryVectorsOperations.norm(along)), rubError, brake.speed) > response.friction * load * (1 - SPARE)) {
      rolls = false;
      fraction = 0;
      rubError = 0;
    }
    if (rough && !rolls) {
      // Integrate ds = (g·n + w·n') dt + dJ from the start or the last proved roll.
      // The nonnegative curvature term can only decrease J. The same bound
      // covers every earlier instant, so allow the whole impulse in this step.
      pressure = upperSum(pressure, upperProduct(h, weight));
      pushed = upperProduct(response.friction, upperTotal(pressure, rise, vertical));
      spunByFriction = upperDiv(pushed, share * radius * (1 - SPARE));
    }
    const torque = AutoMovieGeometryVectorsOperations.cross(n, g);
    const gain = along.map((one, axis) =>
      next[7 + axis]! - state[7 + axis]! - h * (gainAt[axis]! + (1 - fraction) * one - (bend / 2) * n[axis]!));
    const spun = torque.map((one, axis) =>
      next[10 + axis]! - state[10 + axis]! - (h * fraction * one) / (share * radius));
    // Projecting gravity onto two tangent planes differs by at most |g| times the chord of the normals.
    const force: number = upperTotal(normalError, rubError, brake.speed, upperProduct(bend, tilt), bend / 2, carrierChange, upperProduct(vertical, rate));
    const speedError: number = upperTotal(AutoMovieGeometryVectorsOperations.norm(gain), upperProduct(h, force),
      upperProduct(4 * SPARE, upperSum(pace.speed, upperProduct(h, weight))));
    const spinError: number = upperTotal(AutoMovieGeometryVectorsOperations.norm(spun), upperDiv(upperProduct(h, rubError), share * radius), upperProduct(h, upperSum(angular, brake.spin)),
      upperProduct(4 * SPARE, pace.turning));
    // The stored centre also eases a cubic shift. Its magnitude bounds the displacement inside the step.
    const shift = g.map((_, axis) =>
      next[axis]! - state[axis]! - (h / 2) * (state[7 + axis]! + next[7 + axis]!));
    // At the end of an impact window the shift is already in progress. Its speed
    // and the interpolated endpoint speeds may then differ by twice its peak rate.
    const eased = from === way.start ? AutoMovieGeometryVectorsOperations.norm(shift) :
      upperProduct(2 * h, way.extraSpeed?.(0) ?? 0);
    place = upperTotal(place, upperProduct(h, upperTotal(velocity, pushed, speedError / 2, upperProduct(height, rate))), eased, start.blur, finish.blur);
    const cross = AutoMovieGeometryVectorsOperations.cross(omega, next.subarray(10, 13));
    turn = upperTotal(turn, upperProduct(h, upperTotal(turning, spunByFriction, spinError / 2)), upperProduct(h * h, AutoMovieGeometryVectorsOperations.norm(cross)) / 12, SPARE);
    velocity = upperSum(velocity, speedError);
    turning = upperSum(turning, spinError);
    most = Math.max(most, upperDiv(upperSum(place, height), distance), upperDiv(turn, angle)) * (1 + SPARE);
    if (most * distance > PROVED * given.near) return null;
    if (way !== run[run.length - 1]) {
      state.set(next);
      start = finish;
      touch = readGap(given, state, solid, way.end);
    }
  }
  return { most, gap: {
    place: upperSum(place, height), turn, speed: upperTotal(velocity, vertical, pushed),
    turning: upperSum(turning, spunByFriction), energy: Infinity,
  } };
}
