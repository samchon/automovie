import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFlightAim } from "./IFlightAim";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTime } from "./IFlightTime";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { STATE } from "./STATE";
import { boundRetreat } from "./boundRetreat";
import { fallFreely } from "./fallFreely";
import { finalPull } from "./finalPull";
import { findPass } from "./findPass";
import { flightSearch } from "./flightSearch";
import { passStations } from "./passStations";
import { pushBody } from "./pushBody";
import { readFlyingRoot } from "./readFlyingRoot";
import { readWays } from "./readWays";
import { writeRoot } from "./writeRoot";

/**
 * Find how long a body that leaves with a given speed flies to a place.
 *
 * For a centred body under constant acceleration the whole excursion of the target gives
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
  const fixed = body.firm && !given.outside && state[10] === 0 && state[11] === 0 && state[12] === 0 &&
    !given.sway?.some((rate) => rate !== 0);
  const constant = (centred || fixed) && !given.outside;
  const reach = 2 * (far + (constant ? travel : 0) + near);
  let seconds = Math.max(PICTURE, weight > 0
    ? (speed + Math.sqrt(speed * speed + 2 * weight * reach)) / weight
    : speed > 0 ? reach / speed : constant ? stop - begins + PICTURE : ASSUMED);
  const { pending, horizon } = flightSearch(given.outside, seconds, travel > 0 ? stop : begins);
  let [from, own]: [number, Float64Array] = [begins, state];
  let nearest = { second: begins, distance: far };
  let lastDistance = far;
  let away = far > near;
  const sample = new Float64Array(STATE);
  let complete = constant;
  for (;;) {
    const end = begins + seconds;
    const ways = fallFreely(given, own, from, end);
    for (const way of ways) flown.push(way);
    let closer = false;
    if (centred || fixed) {
      let pass: typeof nearest | null = null;
      // Each stored free step is parabolic even with a varying force. Its stations
      // give candidate times. boundPass checks the true movement against that choice.
      for (const way of ways) {
        way.read(way.start, sample, "right");
        // A fixed offset under gravity gives a single parabola from the root.
        const origin = centred ? { x: sample[0]!, y: sample[1]!, z: sample[2]! } : { x, y, z };
        const velocity = { x: sample[7]!, y: sample[8]!, z: sample[9]! };
        const [a, b, c] = way.pull!;
        const pull = { x: a, y: b, z: c };
        for (const second of passStations(at, way.start, way.end, { origin, gravity: pull, velocity }, begins)) {
          way.read(second, sample, "left");
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(at, second, "left", place);
          const root = centred ? sample : writeRoot(body, second, sample, 1);
          const distance = Math.hypot(root[0]! - place[0]!, root[1]! - place[1]!, root[2]! - place[2]!);
          if (pass && distance > near) return only(pass.second - begins);
          closer = distance < lastDistance;
          lastDistance = distance;
          if (distance < nearest.distance) nearest = { second, distance };
          if (away && distance <= near && (!pass || distance < pass.distance)) pass = { second, distance };
          away ||= distance > near;
        }
      }
      if (pass) return only(pass.second - begins);
    } else {
      const found = findPass(
        (second, out) => {
          const root: Float64Array = readFlyingRoot(body, ways, second);
          out.set(root.subarray(0, 3));
          out.set(root.subarray(7, 10), 3);
        },
        at, from, end, near,
      );
      if (found.first) return only(found.first.second - begins);
      if (found.nearest.distance < nearest.distance) nearest = found.nearest;
      closer = found.nearest.second === end;
    }
    if (complete) return missed(nearest);
    const tail = centred && end > pending ? finalPull(given, end) : null;
    if (!tail && end >= horizon) return missed(nearest);
    if (!tail && !closer && end > pending && centred && given.outside) {
      // A smooth force can reverse even when no change of law is scheduled.
      // Check the remaining interval first on the proposed path. Timing
      // repeats this test with the measured drift of the retained path.
      const apart = { place: 0, turn: 0, speed: 0, turning: 0 };
      if (boundRetreat(given, at, { way: ways[ways.length - 1]!, to: end, apart }, horizon, nearest.distance))
        return missed(nearest, horizon);
    }
    from = end;
    const last = new Float64Array(STATE);
    readWays(ways, from, last);
    own = pushBody(given, last, from);
    if (tail) {
      // The target now holds still. Beyond this parabola's excursion
      // even returning through its current distance cannot improve the miss.
      const g = AutoMovieGeometryVector3.length(tail);
      const v = Math.hypot(own[7]!, own[8]!, own[9]!);
      const reach = 2 * (lastDistance + near);
      const more = g > 0 ? (v + Math.sqrt(v * v + 2 * g * reach)) / g : v > 0 ? reach / v : 0;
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
      const next = Math.min(2 * seconds, horizon - begins);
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
    return nearest.distance <= near ? result : { ...result, nearest: { distance: nearest.distance, searched: flown, through } };
  }
}

/**
 * Fixed film-second fallback (`1 s`) used only when both gravity and initial
 * speed are zero so no physical time scale exists. Always reported via a
 * finding or nearest-pass fallback.
 */
const ASSUMED: number = 1;
