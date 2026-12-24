import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import type { IFlightAim } from "./IFlightAim";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightWay } from "./IFlightWay";
import type { IFlown } from "./IFlown";
import { aimBounce } from "./aimBounce";
import { aimFlight } from "./aimFlight";
import { checkFlight } from "./checkFlight";
import { keepLaterWishes } from "./keepLaterWishes";
import { prepareFlightCase } from "./prepareFlightCase";
import { prepareForcedWay } from "./prepareForcedWay";
import { readTop } from "./readTop";
import { walkFlight } from "./walkFlight";
import { writeRoot } from "./writeRoot";

/**
 * Find the begin that the wishes ask for, and follow the body from there.
 *
 * What cannot be done is told, and the nearest flight that was found is given.
 */
export function flyBody(
  props: AutoMoviePhysicsFlight.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsFlight.IFlight, AutoMoviePhysicsFlight.IFlight> {
  const report: IFindingReport = createFindingReport(
    "AutoMoviePhysicsFlight.fly",
  );
  const { body: { body: number }, start, tolerance } = props;
  const { start: begins } = props.interval;
  const lasts: boolean = props.interval.end > begins;
  const end: number = lasts ? props.interval.end : begins;
  if (!lasts)
    report.tell("range", [begins, props.interval.end], "an end behind the begin", `The flight of body ${number} begins at second ${begins} and ends at ${props.interval.end}. The body stands at its begin.`, "Give the flight a length.");
  const given: IFlightCase = prepareFlightCase(report, props, begins, end);
  const wishes: readonly AutoMoviePhysicsFlight.IWish[] = lasts
    ? keepLaterWishes(report, props.wishes, begins)
    : [];
  const aimed: IFlightAim = aimFlight(given, start, wishes, begins);
  const { arrival, sensitivity } = aimed;
  let { state, decides, chosen } = aimed;
  const places = wishes.filter((wish) => wish.type === "place");
  const last = places.find(({ second }) => second !== null) ??
    places[places.length -
    1];
  // The timing does not know the end, so its flights may differ by the time that counts as met.
  if (last && arrival !== null && begins + arrival > end + tolerance.time)
    report.tell("range", [last.statement, begins + arrival, end], `an arrival up to second ${end}`, `Body ${number} gets to its last place at second ${begins + arrival}, and the flight ends at ${end}, on the way.`, "Let the flight last as long as its timing says, or state the second of the arrival.", [last.statement]);

  const touch = wishes.find((wish) => wish.type === "touch");
  if (touch && last && arrival !== null && start.velocity === null) {
    const bounced = aimBounce(
      given,
      state,
      begins,
      touch,
      last,
      arrival,
      wishes.indexOf(touch) < wishes.indexOf(last),
    );
    if (bounced) {
      ({ state } = bounced);
      decides = { ...decides, speed: [...decides.speed, touch.statement] };
      if (bounced.several && !chosen.includes("speed"))
        chosen = ["speed", ...chosen];
    }
  }

  const flown: IFlown = walkFlight(given, state, begins, end);
  const { body, mass, gravity, outside } = given;
  let top: number = 0;
  if (wishes.some(({ type }) => type === "height")) {
    // The height is that of the free flight, whatever it meets on the way up.
    const weight: number = Vector.length(gravity);
    const up: IAutoMovieVector3 = weight === 0
      ? { x: 0, y: 0, z: 0 }
      : Vector.scale(gravity, -1 / weight);
    const rise: number = Math.max(
      0,
      state[7] * up.x + state[8] * up.y + state[9] * up.z,
    );
    const way: IFlightWay | null = outside &&
      prepareForcedWay(body, mass, gravity, outside, state, begins, end, given.distance, given.angle);
    top =
      way ? readTop(way, up) : weight === 0 ? 0 : (rise * rise) / (2 * weight);
  }
  checkFlight(given, wishes, decides, state, begins, top, flown);
  const [, , , , , , , x, y, z, a, b, c] = writeRoot(body, begins, state, 1);
  const { move, stretches, touches, exits, parted, stopped, end: until, distance, angle } = flown;
  return answerWith(
    {
      pieces: {
        body: number,
        interval: { start: begins, end: until },
        holder: -1,
        place: move.place,
        attitude: move.attitude,
        coordinates: [],
        still: new Float64Array(),
      },
      stretches,
      touches,
      exits,
      parted,
      stopped,
      chosen,
      sensitivity,
      start: {
        linear: { x, y, z },
        angular: {
          x: Math3.degrees(a),
          y: Math3.degrees(b),
          z: Math3.degrees(c),
        },
      },
      error: { distance, angle: Math3.degrees(angle) },
    },
    report.findings,
  );
}
