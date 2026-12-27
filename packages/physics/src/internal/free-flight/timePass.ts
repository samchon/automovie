import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTime } from "./IFlightTime";
import type { IFlightWay } from "./IFlightWay";
import { PICTURE } from "./PICTURE";
import { STATE } from "./STATE";
import { fallFreely } from "./fallFreely";
import { findPass } from "./findPass";
import { pushBody } from "./pushBody";
import { readFlyingRoot } from "./readFlyingRoot";
import { readWays } from "./readWays";
import { writeRoot } from "./writeRoot";

/**
 * Find how long a body that leaves with a given speed flies to a place.
 *
 * It is followed for as long as it can take to rise and to fall back past that place, and for twice that time while
 * it still comes nearer at the end. It arrives where it first is within what counts as met. Else the
 * nearest place of its flight counts, and is told.
 *
 * @param state About the centre of mass at the begin.
 */
export function timePass(
  given: IFlightCase,
  state: Float64Array,
  begins: number,
  { statement, at }: AutoMoviePhysicsFlight.IWishPlace,
): IFlightTime {
  const { report, body, gravity, near } = given;
  const only = (seconds: number): IFlightTime => ({
    least: seconds,
    most: seconds,
    prefers: seconds,
    several: false,
  });
  const place: Float64Array = new Float64Array(3);
  Cubic.readStagedCurve(at, begins, "right", place);
  const [x, y, z] = writeRoot(body, begins, state, 1);
  const far: number = Vector.distance(
    { x, y, z },
    { x: place[0], y: place[1], z: place[2] },
  );
  const speed: number = Vector.length({
    x: state[7],
    y: state[8],
    z: state[9],
  });
  const weight: number = Vector.length(gravity);
  let seconds: number = Math.max(
    PICTURE,
    weight > 0
      ? (speed + Math.sqrt(speed * speed + 4 * weight * (far + near))) / weight
      : speed > 0
        ? (2 * (far + near)) / speed
        : ASSUMED,
  );
  // A flight that has to go on does so from its end, which was the nearest place of what lies before it.
  let [from, own]: [number, Float64Array] = [begins, state];
  for (let round: number = 0;; ++round) {
    const ways: readonly IFlightWay[] = fallFreely(
      given,
      own,
      from,
      begins + seconds,
    );
    const { first, nearest } = findPass(
      (second, out) => {
        const root: Float64Array = readFlyingRoot(body, ways, second);
        out.set(root.subarray(0, 3));
        out.set(root.subarray(7, 10), 3);
      },
      at,
      from,
      begins + seconds,
      near,
    );
    if (first) return only(first.second - begins);
    if (nearest.second === begins + seconds && round < DOUBLINGS) {
      from = begins + seconds;
      const last: Float64Array = new Float64Array(STATE);
      readWays(ways, from, last);
      own = pushBody(given, last, from);
      seconds *= 2;
      continue;
    }
    if (nearest.distance <= near)
      report.tell(
        "range",
        [statement, begins],
        "a place that it has to get to",
        `The body is at the place of statement ${statement} when it leaves, and with the speed that is given it does not come back to it. Its flight there takes no time.`,
        "Change the speed, or move the place.",
      );
    else
      report.tell(
        "missed",
        [statement, nearest.distance, nearest.second - begins],
        `a distance of at most ${near} metres`,
        `With the speed that is given the body passes the place of statement ${statement} at ${nearest.distance} metres, ${nearest.second - begins} seconds after it leaves.`,
        "Leave the speed open, or move the place.",
        [statement],
      );
    return only(nearest.second - begins);
  }
}

/**
 * Dimensionless upper doubling count (`8`, spanning `2^8 = 256×` the vacuum
 * ballistic flight time to bracket heavily damped trajectories). When exhausted
 * without passing within `near`, returns the nearest approach and reports the
 * unmet wish via `report.tell`. Invariant under length and time unit rescaling.
 */
const DOUBLINGS: number = 8;

/**
 * Fixed film-second fallback (`1 s`) used only when both gravity and initial
 * speed are zero so no physical time scale exists. Always reported via a
 * finding or nearest-pass fallback.
 */
const ASSUMED: number = 1;
