import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFlightAim } from "./IFlightAim";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTime } from "./IFlightTime";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { SPARE } from "./SPARE";
import { STATE } from "./STATE";
import { boundPass } from "./boundPass";
import { boundRetreat } from "./boundRetreat";
import { boundRoot } from "./boundRoot";
import { fallFreely } from "./fallFreely";
import { finalPull } from "./finalPull";
import { findPass } from "./findPass";
import { flightSearch } from "./flightSearch";
import { passStations } from "./passStations";
import { prepareArc } from "./prepareArc";
import { prepareFlightEvents } from "./prepareFlightEvents";
import { pushBody } from "./pushBody";
import { readFlyingRoot } from "./readFlyingRoot";
import { readWays } from "./readWays";
import { writeRoot } from "./writeRoot";

/**
 * Find how long a body that leaves with a given speed flies to a place.
 *
 * For a rigid body under constant acceleration the whole excursion of the target and root gives
 * a finite search. Otherwise double the trial while the body still comes nearer or the target
 * has further motion, or a scheduled change can redirect the body. Keep the nearest
 * place across trials when there is no arrival.
 *
 * @param state About the centre of mass at the begin.
 * @returns The time, and the movements up to it, one at least. The last one may go on behind it.
 */
export function timePass(
  given: IFlightCase,
  state: Float64Array,
  begins: number,
  { statement, at }: AutoMoviePhysicsFlight.IWishPlace,
): { readonly time: IFlightTime; readonly ways: readonly IFlightWay[]; readonly nearest?: IFlightAim["nearest"] } {
  const { report, body, gravity, near } = given;
  const flown: IFlightWay[] = [];
  const only = (seconds: number): ReturnType<typeof timePass> => ({
    time: {
      least: seconds,
      most: seconds,
      prefers: seconds,
      several: false,
    },
    ways: flown.filter(({ start }) => start <= begins + seconds),
  });
  const place: Float64Array = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(at, begins, "right", place);
  const [x, y, z] = writeRoot(body, begins, state, 1);
  const far: number = AutoMovieGeometryVector3.distance(
    { x, y, z },
    { x: place[0], y: place[1], z: place[2] },
  );
  const speed: number = AutoMovieGeometryVector3.length({
    x: state[7],
    y: state[8],
    z: state[9],
  });
  const weight: number = AutoMovieGeometryVector3.length(gravity);
  const shape = new Float64Array(15);
  body.read(begins, shape);
  const centred = body.firm && shape[0] === 0 && shape[1] === 0 && shape[2] === 0;
  const stop = AutoMovieGeometryCubicPieceOperations.curveKnotSecond(at.times, at.times.length - 1, (at.repeats?.count ?? 1) - 1);
  const travel = stop > begins ? Math.sqrt(3) * AutoMovieGeometryCubicPieceOperations.stagedCurveVariation(at) : 0;
  // Once |g| t²/2 - |v| t (or |v| t in weightlessness) exceeds the reach of the target
  // plus the initial miss, no later instant can improve that miss. The excursion includes
  // every repeat and the terminal hold. With other forces this is only a trial interval.
  const axis = !given.sway?.some((rate) => rate !== 0);
  const spin = centred ? 0 : Math.hypot(state[10]!, state[11]!, state[12]!);
  const fixed = body.firm && !given.outside && spin === 0 && axis;
  const constant = body.firm && !given.outside && (centred || weight > 0 || speed > 0 || axis);
  // Rotation can move the root by at most two lever lengths. If
  // the centre stands still a single turn after the target stops
  // exhausts all later distances for a fixed axis.
  const lever = centred || fixed ? 0 : Math.hypot(shape[0]!, shape[1]!, shape[2]!);
  const reach = 2 * (far + (constant ? travel + lever : 0) + near);
  const orbit = constant && !centred && weight === 0 && speed === 0 && spin > 0;
  let seconds = Math.max(PICTURE, weight > 0
    ? (speed + Math.sqrt(speed * speed + 2 * weight * reach)) / weight
    : speed > 0 ? reach / speed : orbit ? Math.max(0, stop - begins) + 2 * Math.PI / spin
    : constant ? stop - begins + PICTURE : ASSUMED);
  let [from, own]: [number, Float64Array] = [begins, state];
  let nearest = { second: begins, distance: far };
  let lastDistance = far;
  let away = far > near;
  const sample = new Float64Array(STATE);
  let complete = constant;
  if (constant && (centred || fixed) && weight === 0 && travel === 0 && seconds < Infinity) {
    // Project the held place onto the ray of the root. Once the ray
    // leaves the tolerance ball it cannot return to the same place.
    const dx = place[0]! - x, dy = place[1]! - y, dz = place[2]! - z;
    const along = speed > 0
      ? dx * (state[7]! / speed) + dy * (state[8]! / speed) + dz * (state[9]! / speed)
      : 0;
    const duration = along > 0 ? along / speed : 0;
    const second = begins + duration;
    if (duration <= seconds && second < Infinity) {
      const t = second - begins;
      const distance = Math.hypot(dx - t * state[7]!, dy - t * state[8]!, dz - t * state[9]!);
      given.work?.debit("operations");
      flown.push(prepareArc({
        state, start: begins, end: begins + seconds, sway: given.sway,
        pull: [0, 0, 0], twist: [0, 0, 0],
      }));
      if (away && t > 0 && distance <= near) return only(t);
      if (distance < far) nearest = { second, distance };
      return missed(nearest);
    }
  }
  if (orbit && travel === 0 && seconds < Infinity) {
    // For root radius r and target offset d, maximise d·R(t)r.
    // The constant axial part drops out, leaving one sinusoid.
    const centre = { x: state[0]!, y: state[1]!, z: state[2]! };
    const normal = { x: state[10]! / spin, y: state[11]! / spin, z: state[12]! / spin };
    const tangent = AutoMovieGeometryVector3.cross(normal, AutoMovieGeometryVector3.subtract({ x, y, z }, centre));
    const d = AutoMovieGeometryVector3.subtract({ x: place[0]!, y: place[1]!, z: place[2]! }, centre);
    const cosine = AutoMovieGeometryVector3.dot(tangent, AutoMovieGeometryVector3.cross(normal, d));
    const sine = AutoMovieGeometryVector3.dot(tangent, d);
    const phase = sine === 0 && cosine === 0 ? 0 : AutoMovieGeometryMath.atan2(sine, cosine);
    const duration = (phase > 0 && away ? phase : phase + 2 * Math.PI) / spin;
    if ((phase !== 0 || !away) && (cosine !== 0 || sine !== 0) &&
        duration > 0 && begins + duration > begins && begins + duration < Infinity) {
      const ways = fallFreely(given, state, begins, begins + duration);
      flown.push(ways[0]!);
      const distance = (at: number): number => {
        const root = readFlyingRoot(body, ways, at);
        return Math.hypot(root[0]! - place[0]!, root[1]! - place[1]!, root[2]! - place[2]!);
      };
      const gap = distance(begins + duration);
      if (gap <= near && (away || distance(begins + duration - Math.PI / spin) > near)) return only(duration);
      if (gap < far) nearest = { second: begins + duration, distance: gap };
    } else flown.push(...fallFreely(given, state, begins, begins + PICTURE));
    return missed(nearest);
  }
  const targetStops = travel > 0 ? stop : begins;
  const { pending, horizon, retreatFrom } = flightSearch(given.outside, seconds, targetStops);
  const events = prepareFlightEvents(given.outside);
  const heldPlace: Float64Array | null = targetStops < Infinity ? new Float64Array(3) : null;
  if (heldPlace !== null)
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(at, targetStops, "right", heldPlace);
  for (;;) {
    const end = begins + seconds;
    let closer = false;
    const approach: { pass?: typeof nearest } = {};
    const inspect = (way: IFlightWay): boolean => {
      // Each stored free step is parabolic even with a varying force. Its stations
      // give candidate times. boundPass checks the true movement against that choice.
      way.read(way.start, sample, "right");
      const [a, b, c] = way.pull!;
      // Once the target holds still, a centred parabola whose distance derivative
      // (d + v t + a t²/2)·(v + a t) has nonnegative coefficients and positive start
      // is strictly receding on [way.start, way.end], skipping polynomial isolation.
      if (centred && heldPlace !== null && way.start > targetStops && !approach.pass &&
          recedes(sample, heldPlace, a, b, c)) {
        way.read(way.end, sample, "left");
        const distance: number = Math.hypot(
          sample[0]! - heldPlace[0]!,
          sample[1]! - heldPlace[1]!,
          sample[2]! - heldPlace[2]!,
        );
        closer = distance < lastDistance;
        lastDistance = distance;
        if (distance < nearest.distance) nearest = { second: way.end, distance };
        away ||= distance > near;
        return false;
      }
      // A fixed offset under gravity gives a single parabola from the root.
      const origin = centred ? { x: sample[0]!, y: sample[1]!, z: sample[2]! } : { x, y, z };
      const velocity = { x: sample[7]!, y: sample[8]!, z: sample[9]! };
      const pull = { x: a, y: b, z: c };
      for (const second of passStations(at, way.start, way.end, { origin, gravity: pull, velocity }, begins)) {
        way.read(second, sample, "left");
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(at, second, "left", place);
        const root = centred ? sample : writeRoot(body, second, sample, 1);
        const distance = Math.hypot(root[0]! - place[0]!, root[1]! - place[1]!, root[2]! - place[2]!);
        const { pass } = approach;
        if (pass && distance > near) return true;
        closer = distance < lastDistance;
        lastDistance = distance;
        if (distance < nearest.distance) nearest = { second, distance };
        if (away && distance <= near && (!pass || distance < pass.distance)) approach.pass = { second, distance };
        away ||= distance > near;
      }
      return false;
    };
    const ways = fallFreely(given, own, from, end, events, centred || fixed ? inspect : undefined);
    for (const way of ways) flown.push(way);
    if (centred || fixed) {
      if (approach.pass) return only(approach.pass.second - begins);
    } else {
      const found = findPass(
        (second, out) => {
          const root: Float64Array = readFlyingRoot(body, ways, second);
          out.set(root.subarray(0, 3));
          out.set(root.subarray(7, 10), 3);
        },
        at, from, end, near,
        body.firm && ways.length === 1 && ways[0]!.pace
          ? boundRoot(body, ways[0]!.pace(from, end), from, end).acceleration : undefined,
      );
      // The fixed centre's orbit above and a centred parabola have
      // analytic stations. For a translating, rotating root, certify
      // the candidate against the whole path, including earlier turns.
      if (!given.outside && given.time) {
        const witness = found.first ?? found.nearest;
        const apart = { place: 0, turn: 0, speed: 0, turning: 0 };
        if ((!constant || !boundPass({ way: ways[0]!, from, to: end, apart }, body, at, witness.second,
          given.time, near, found.first ? undefined : witness.distance)) && report.once("turning-pass"))
          report.tell(
            "undecided",
            [statement, witness.second, given.time],
            "a passage within the stated tolerance of time",
            `The turning root can pass the place of statement ${statement} at another time within the unresolved distance.`,
            "State the arrival time or allow more error in time.",
            [],
            "warning",
          );
      }
      if (found.first) return only(found.first.second - begins);
      if (found.nearest.distance < nearest.distance) nearest = found.nearest;
      closer = found.nearest.second === end;
    }
    if (complete) return missed(nearest);
    const last = new Float64Array(STATE);
    readWays(ways, end, last);
    const nextOwn = pushBody(given, last, end, events?.pushes(end));
    const tail = (centred || (body.firm && axis && given.outside?.freeFrom !== undefined && end >= given.outside.freeFrom)) &&
      end >= pending && end > targetStops ? finalPull(given, end) : null;
    if (!tail && end >= horizon) return missed(nearest);
    if (!tail && !closer && end > retreatFrom && centred && given.outside) {
      // A smooth force can reverse even when no change of law is scheduled.
      // Check the remaining interval first on the proposed path. Timing
      // repeats this test with the measured drift of the retained path.
      const apart = { place: 0, turn: 0, speed: 0, turning: 0 };
      if (boundRetreat(given, at, { way: ways[ways.length - 1]!, to: end, apart },
        horizon, nearest.distance, nearest.second))
        return missed(nearest, horizon);
    }
    from = end;
    own = nextOwn;
    if (tail) {
      // The target now holds still. If the constant-pull parabola is already
      // strictly non-approaching on [end, Infinity), no later instant can improve
      // the miss or return to the target.
      if (centred && heldPlace !== null && recedes(own, heldPlace, tail.x, tail.y, tail.z)) {
        complete = true;
        return missed(nearest);
      }
      // The target now holds still. Beyond this parabola's excursion
      // even returning through its current distance cannot improve the miss.
      const g = AutoMovieGeometryVector3.length(tail);
      const v = Math.hypot(own[7]!, own[8]!, own[9]!);
      if (!centred) {
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(at, end, "right", place);
        lastDistance = Math.hypot(own[0]! - place[0]!, own[1]! - place[1]!, own[2]! - place[2]!);
      }
      const reach = 2 * (lastDistance + near + lever);
      let more = g > 0 ? (v + Math.sqrt(v * v + 2 * g * reach)) / g : v > 0 ? reach / v : 0;
      if (!centred && g === 0 && v === 0) {
        // A constant net force does not decide the moment. Only a
        // torque-free rotation about one axis repeats after one turn.
        const rate = Math.hypot(own[10]!, own[11]!, own[12]!);
        if (rate > 0) more = 2 * Math.PI / rate;
      }
      if (more === 0 && g === 0 && v === 0) {
        complete = true;
        return missed(nearest);
      }
      // Check the same rounded end used by the next trial for overflow.
      const next = seconds + more;
      const until = begins + next;
      if (until > end && until < Infinity) {
        complete = true;
        seconds = next;
      } else return missed(nearest);
    } else {
      let next = Math.min(2 * seconds, horizon - begins);
      // Stop right at `pending` so a law ending there switches to its analytic
      // tail immediately rather than overshooting up to 2x past `pending`.
      if (pending > end && begins + next > pending) next = pending - begins;
      // Doubling the duration or adding the launch second can overflow.
      const until = begins + next;
      if (until > end && until < Infinity) seconds = next;
      else return missed(nearest);
    }
  }

  function missed(nearest: { readonly distance: number; readonly second: number }, through?: number): ReturnType<typeof timePass> {
    const scope = complete ? "" : ` The search covers ${through === undefined ? seconds : through - begins} seconds. A later approach remains open.`;
    if (nearest.distance <= near)
      report.tell(
        "range",
        [statement, begins],
        "a place that it has to get to",
        `The body starts at the place of statement ${statement}. No return was found with the given speed. Its flight there takes no time.${scope}`,
        "Change the speed, or move the place.",
      );
    else
      report.tell(
        "missed",
        [statement, nearest.distance, nearest.second - begins],
        `a distance of at most ${near} metres`,
        `With the speed that is given the body passes the place of statement ${statement} at ${nearest.distance} metres, ${nearest.second - begins} seconds after it leaves.${scope}`,
        "Leave the speed open, or move the place.",
        [statement],
      );
    const result = only(nearest.second - begins);
    // A tail discarded by the nominal parabola must still be excluded
    // with the retained position and velocity errors.
    const limit = complete && given.outside ? Infinity : through;
    return nearest.distance <= near ? result : {
      ...result, nearest: { distance: nearest.distance, searched: flown, through: limit },
    };
  }
}

/**
 * Fixed film-second fallback (`1 s`) used only when both gravity and initial
 * speed are zero so no physical time scale exists. Always reported via a
 * finding or nearest-pass fallback.
 */
const ASSUMED: number = 1;

/** Certify nonnegative coefficients of the distance derivative, allowing for cancellation. */
function recedes(
  state: Float64Array,
  target: Float64Array,
  a: number,
  b: number,
  c: number,
): boolean {
  const x = state[0]! - target[0]!, y = state[1]! - target[1]!, z = state[2]! - target[2]!;
  const u = state[7]!, v = state[8]!, w = state[9]!;
  const first = x * u + y * v + z * w;
  const speed = u * u + v * v + w * w;
  const second = speed + x * a + y * b + z * c;
  const third = u * a + v * b + w * c;
  // The remaining cubic coefficient is half the squared acceleration.
  // A doubtful sign leaves the full station search in charge.
  return first > SPARE * (Math.abs(x * u) + Math.abs(y * v) + Math.abs(z * w)) &&
    second > SPARE * (speed + Math.abs(x * a) + Math.abs(y * b) + Math.abs(z * c)) &&
    ((u * a >= 0 && v * b >= 0 && w * c >= 0) ||
      third > SPARE * (Math.abs(u * a) + Math.abs(v * b) + Math.abs(w * c)));
}
