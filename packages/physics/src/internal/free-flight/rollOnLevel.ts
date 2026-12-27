import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { STATE } from "./STATE";
import { holdRoot } from "./holdRoot";
import { placeMove } from "./placeMove";
import { prepareArc } from "./prepareArc";
import { readGap } from "./readGap";
import { writeRoot } from "./writeRoot";

/**
 * Follow a straight slide or roll to the next change of kind on a fixed level face.
 *
 * While sliding from zero spin, friction removes speed at μg and slip at
 * μg(1 + mr²/I). In pure rolling a resisting moment mgd slows the centre at
 * gd/(r(1 + I/(mr²))). Both arcs stay on the segment between their ends.
 * Check the supported endpoint, since the free fall can pass through the box.
 *
 * @returns The exact stretch, or null to follow the surface one picture at a time.
 */
export function rollOnLevel(
  given: IFlightCase,
  solid: number,
  state: Float64Array,
  start: number,
  end: number,
  still: number,
  inertia: number,
  sliding: number,
): { readonly kind: "slides" | "rolls"; readonly touch: IFlightTouch; readonly way: IFlightWay } | null {
  const { body, gravity, mass, distance, angle } = given;
  const floor = given.solids[solid]!;
  const box = floor.solid;
  if (box.kind !== "box" || given.outside || given.sway?.some((rate) => rate !== 0) ||
    !given.equal || given.meets.length !== 1 ||
    gravity.x !== 0 || gravity.z !== 0 || state[8] !== 0 || state[11] !== 0 ||
    !constant(floor.place) || !constant(floor.attitude)) return null;
  const frame = new Float64Array(7);
  placeMove(floor, start, frame, 0);
  const { rotation, position } = box.transform;
  if (frame[3] !== 0 || frame[4] !== 0 || frame[5] !== 0 ||
    rotation.x !== 0 || rotation.y !== 0 || rotation.z !== 0) return null;
  const radius = given.ball!;
  const { halfExtents } = box;
  const onFace = (at: Float64Array): boolean =>
    Math.abs(at[0]! - frame[0]! - position.x) + distance < halfExtents.x &&
    Math.abs(at[2]! - frame[2]! - position.z) + distance < halfExtents.z &&
    Math.abs(at[1]! - frame[1]! - position.y - halfExtents.y - radius) <= distance;
  const vx = state[7]!;
  const vz = state[9]!;
  const speed = Math.sqrt(vx * vx + vz * vz);
  const supported = speed > still && gravity.y < 0 && onFace(state);
  if (!supported) return null;
  const slides = state[10] === 0 && state[12] === 0;
  if (!slides) {
    const sx = vx + radius * state[12]!;
    const sz = vz - radius * state[10]!;
    const slip = Math.sqrt(sx * sx + sz * sz);
    const rolls = slip <= still && slip * (end - start) <= radius * angle &&
      vx * state[10]! + vz * state[12]! === 0;
    if (!rolls) return null;
  }
  const share = inertia / (mass * radius * radius);
  const loss = -gravity.y *
    (slides ? sliding : floor.rolling / (radius * (1 + share)));
  const rate = slides ? loss * (1 + 1 / share) : loss;
  const duration = rate === 0
    ? end - start
    : Math.min(end - start, speed / rate);
  const to = duration === end - start ? end : Math.min(start + duration, end);
  const long = to - start > PICTURE;
  if (!long) return null;
  const ax = -loss * (vx / speed);
  const az = -loss * (vz / speed);
  const turn = slides ? -1 / (share * radius) : 1 / radius;
  const way = prepareArc({
    state,
    start,
    end: to,
    pull: [ax, 0, az],
    twist: [az * turn, 0, -ax * turn],
  });
  const last = new Float64Array(STATE);
  way.read(to, last);
  if (!onFace(last)) return null;
  const touch = readGap(
    given,
    holdRoot(writeRoot(body, to, last, 1), to),
    solid,
    to,
  );
  if (touch.normal[1] === 1 && Math.abs(touch.gap) <= distance)
    return {
      kind: slides ? "slides" : "rolls",
      touch,
      // Keep the original sampling bound for a turn with angular acceleration.
      way: loss === 0 ? way : { ...way, step: PICTURE },
    };
  return null;
}

/** A single stationary piece has no jump on either side of the end. */
function constant(curve: IAutoMovieStagedCurve): boolean {
  return curve.times.length === 2 && !curve.repeats &&
    curve.coefficients.every((value, index) => index % 4 === 0 || value === 0);
}
