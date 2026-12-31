import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { standsWithin } from "../loose-simulation/standsWithin";
import type { IFlightCase } from "./IFlightCase";
import type { IFlown } from "./IFlown";
import { PROVED } from "./PROVED";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { driveBall } from "./driveBall";
import { placeMove } from "./placeMove";
import { upperTotal } from "./upperTotal";

/**
 * Bound reflections in stationary, mutually orthogonal or parallel
 * faces. The true velocity is continuous in the reflected copies. Folding
 * back is nonexpansive in each coordinate, even across a corner or several
 * returns to one wall. The two accelerations need not have the same sign.
 *
 * A recorded bounce away from its plane leaves a jump of twice that offset
 * in the unfolded path. Charge it, the remaining velocity jump and any
 * penetration of a stored parabola separately. With losses, compare
 * both paths to a straight launch reflected once per coordinate instead.
 */
export function boundReflections(
  given: IFlightCase,
  { ways, marks, first, touches, stopped }: Pick<IFlown, "ways" | "marks" | "first" | "touches" | "stopped">,
): number {
  const { ball, body, outside, near, distance } = given;
  if (!ball || !given.equal || stopped || touches.length < 2 || first !== 0 || !ways.length ||
      marks.length !== ways.length || outside?.limits.length || outside?.pushes.length ||
      marks.some((m) => m.support >= 0 || m.ride >= 0 || m.passed.length || m.outside !== outside ||
        m.sway?.some((x) => x !== 0))) return Infinity;
  const start = ways[0]!.start, end = ways[ways.length - 1]!.end;
  const h = upperSum(end, -start);
  const shape = new Float64Array(15);
  body.read(start, shape);
  if (!body.stands(start, end) || shape[0] || shape[1] || shape[2] || !(shape[6]! > 0)) return Infinity;
  const initial = new Float64Array(STATE);
  ways[0]!.read(start, initial, "right");
  const speed = upperHypot3(initial[7]!, initial[8]!, initial[9]!);
  // Bootstrap the speed and position together. A normal reflection
  // preserves speed. A step failing either test remains undecided.
  const limit = upperSum(2 * speed, upperDiv(near, h));
  const reach = upperProduct(limit, h);
  const lower = [-Infinity, -Infinity, -Infinity], upper = [Infinity, Infinity, Infinity];
  const bounce = [1, 1, 1];
  const frame = new Float64Array(7);
  let scale = upperSum(reach, ball);
  for (const index of given.meets) {
    const other = given.solids[index]!;
    const { solid, response } = other;
    if (!other.keeps || !response || response === "sticks" || response.friction ||
        !(response.restitution >= 0 && response.restitution <= 1) ||
        other.rolling || solid.kind !== "box" || !standsWithin(other, start, end, "right")) return Infinity;
    placeMove(other, start, frame, 0);
    const { position, rotation } = solid.transform;
    if (frame[3] || frame[4] || frame[5] || rotation.x || rotation.y || rotation.z) return Infinity;
    let faces = 0;
    for (const [axis, key] of AXES.entries()) {
      const centre = frame[axis]! + position[key], extent = solid.halfExtents[key];
      scale = Math.max(scale, Math.abs(frame[axis]!), Math.abs(position[key]), extent, Math.abs(initial[axis]!));
      const blur = 8 * SPARE * scale;
      const offset = initial[axis]! - centre;
      // Even the fastest possible centre stays opposite the face, away
      // from its edges. Only its normal coordinate can reach a boundary.
      if (upperTotal(Math.abs(offset), reach, blur) < extent) continue;
      if (Math.abs(offset) < upperTotal(extent, ball, blur) || ++faces > 1) return Infinity;
      if ((lower[axis] !== -Infinity || upper[axis] !== Infinity) &&
          (response.restitution !== 1 || bounce[axis] !== 1)) return Infinity;
      bounce[axis] = response.restitution;
      if (offset > 0) lower[axis] = Math.max(lower[axis]!, centre + extent + ball);
      else upper[axis] = Math.min(upper[axis]!, centre - extent - ball);
    }
    if (faces !== 1) return Infinity;
  }
  const blur = upperProduct(16 * SPARE, scale);
  const loses = bounce.some((e) => e < 1);
  if (loses && lower.some((x, k) => x > -Infinity && upper[k]! < Infinity)) return Infinity;
  const begin = new Float64Array(STATE), prior = initial.slice(), box = new Float64Array(6);
  let place = 0, rate = 0, penetration = 0, gain = 0;
  let peak = 0;
  for (const way of ways) {
    if (!way.pace || !way.bound || !way.pull) return Infinity;
    const pace = way.pace(way.start, way.end);
    const drive = driveBall(given, shape[6]!, outside, way, way.start, way.end);
    if (!drive || pace.turning || pace.twist) return Infinity;
    const variation = drive.vary({ place: near, turn: 0, speed: upperSum(limit, pace.speed), turning: 0 });
    if (variation.twist || drive.twisting.terms[0] || drive.twisting.rest) return Infinity;
    const acceleration = upperSum(drive.pulling.terms[0]!, variation.pull);
    const dt = upperSum(way.end, -way.start);
    gain = upperSum(gain, upperProduct(acceleration, dt));
    if (!(upperSum(speed, gain) < limit)) return Infinity;
    way.read(way.start, begin, "right");
    if (loses) {
      peak = Math.max(peak, acceleration);
      way.read(way.end, prior, "left");
      // The stored arc stays within a h²/8 of its chord. For the
      // reflected line the chord error peaks at its one possible kink.
      let chord = 0;
      for (let k = 0; k < 3; ++k) {
        const sign = lower[k] === -Infinity ? -1 : 1;
        const wall = sign > 0 ? lower[k]! : upper[k]!;
        const e = bounce[k]!;
        const line = (t: number) => initial[k]! + initial[7 + k]! * (t - start);
        const fold = (x: number) => sign * (x - wall) < 0 ? wall - e * (x - wall) : x;
        const x = line(way.start), y = line(way.end);
        const kink = (x < wall) !== (y < wall) ? (1 + e) * Math.min(Math.abs(x - wall), Math.abs(y - wall)) : 0;
        chord = upperTotal(chord, Math.max(Math.abs(begin[k]! - fold(x)), Math.abs(prior[k]! - fold(y))), kink, blur);
      }
      place = Math.max(place, upperSum(chord, upperProduct(pace.acceleration, upperProduct(dt, dt)) / 8));
      continue;
    }
    way.bound(way.start, way.end, 0, box);
    for (let k = 0; k < 3; ++k) {
      const x = begin[k]!, v = begin[7 + k]!, u = prior[7 + k]!;
      place = upperTotal(place, Math.abs(x - prior[k]!), blur);
      const gap = Math.min(Math.abs(x - lower[k]!), Math.abs(x - upper[k]!));
      const flip = Math.abs(v + u) < Math.abs(v - u) && gap < Infinity;
      if (flip) place = upperSum(place, 2 * upperSum(gap, blur));
      rate = upperTotal(rate, Math.abs(flip ? v + u : v - u), upperProduct(SPARE, Math.abs(v) + Math.abs(u)));
      penetration = Math.max(penetration, lower[k]! - box[k]!, box[k + 3]! - upper[k]!);
    }
    const change = upperProduct(dt, upperSum(acceleration, pace.acceleration));
    place = upperSum(place, upperProduct(dt, upperSum(rate, change / 2)));
    rate = upperSum(rate, change);
    way.read(way.end, prior, "left");
  }
  if (loses) {
    // Inward distance q has free line L. At the first hit s, q(s)=0
    // and q'(s-)<=0. Thereafter q+eL accumulates acceleration with
    // weights -e before s and 1 after. Each later incoming speed costs
    // at most A times the time since the preceding departure. Its impulse
    // is at most twice that, including the limit of sustained support.
    // Thus |q+eL| <= 3At²/2. If L>0 after s, L <= As²/2+As(t-s)
    // and q>=0. Before s folding can only reduce the distance to q.
    // Three coordinates cost at most sqrt(3) times the scalar bound.
    const error = upperSum(place, upperProduct(3 * peak, upperProduct(h, h)));
    return error <= PROVED * near ? upperDiv(error, distance) : Infinity;
  }
  // The stored path itself may stray outside the interval. Folding it
  // moves it by at most twice its distance to the interval per axis.
  const error = upperSum(place, upperProduct(4, upperSum(penetration, blur)));
  return error <= PROVED * near ? upperDiv(error, distance) : Infinity;
}

const AXES = ["x", "y", "z"] as const;
