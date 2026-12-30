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
import type { IFlown } from "./IFlown";
import { aimBounce } from "./aimBounce";
import { aimFlight } from "./aimFlight";
import { checkFlight } from "./checkFlight";
import { fallFreely } from "./fallFreely";
import { keepLaterWishes } from "./keepLaterWishes";
import { prepareFlightCase } from "./prepareFlightCase";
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
  const { body: { body: number }, tolerance } = props;
  const start: AutoMoviePhysicsFlight.IProps["start"] = attitudeStart(
    report,
    number,
    props.start,
  );
  const { start: begins } = props.interval;
  // The time between the two ends can overflow, and no walk ends an infinite one.
  const lasts: boolean = props.interval.end > begins &&
    props.interval.end - begins < Infinity;
  const end: number = lasts ? props.interval.end : begins;
  if (!lasts)
    report.tell("range", [begins, props.interval.end], "an end behind the begin, with a time between them that a number holds", `The flight of body ${number} begins at second ${begins} and ends at ${props.interval.end}. The body stands at its begin.`, "Give the flight an end after its begin.");
  const known: IFlightCase = prepareFlightCase(report, props, begins, end);
  const wishes: readonly AutoMoviePhysicsFlight.IWish[] = lasts
    ? keepLaterWishes(report, props.wishes, begins)
    : [];
  const aimed: IFlightAim = aimFlight(known, start, wishes, begins);
  const { arrival, sway } = aimed;
  const given: IFlightCase = { ...known, sway };
  let { state, decides, chosen } = aimed;
  let last: AutoMoviePhysicsFlight.IWishPlace | undefined;
  let touch: AutoMoviePhysicsFlight.IWishTouch | undefined;
  let touchFirst: boolean = false;
  let height: boolean = false;
  for (const wish of wishes) {
    if (wish.type === "height") height = true;
    if (wish.type === "touch") touch ??= wish;
    if (wish.type === "place" && (!last || last.second === null)) {
      last = wish;
      touchFirst = touch !== undefined;
    }
  }
  // The timing does not know the end, so its flights may differ by the time that counts as met.
  if (last && arrival !== null && begins + arrival > end + tolerance.time)
    report.tell("range", [last.statement, begins + arrival, end], `an arrival up to second ${end}`, `Body ${number} gets to its last place at second ${begins + arrival}, and the flight ends at ${end}, on the way.`, "Let the flight last as long as its timing says, or state the second of the arrival.", [last.statement]);

  if (touch && last && arrival !== null && start.velocity === null) {
    const bounced = aimBounce(
      given,
      state,
      begins,
      touch,
      last,
      arrival,
      touchFirst,
    );
    if (bounced) {
      ({ state } = bounced);
      decides = { ...decides, speed: [...decides.speed, touch.statement] };
      if (bounced.several && !chosen.includes("speed"))
        chosen = ["speed", ...chosen];
    }
  }

  const flown: IFlown = walkFlight(given, state, begins, end);
  const { body, gravity } = given;
  let top: number = 0;
  const weight: number = Vector.length(gravity);
  if (weight > 0 && height) {
    // The height is that of the free flight, whatever it meets on the way up.
    const up: IAutoMovieVector3 = Vector.scale(gravity, -1 / weight);
    const rise: number = state[7] * up.x + state[8] * up.y + state[9] * up.z;
    top = given.outside === null
      ? rise > 0 ? (rise / weight) * (rise / 2) : 0
      : readTop(
          fallFreely(given, state, begins, Math.max(end, begins + (2 * rise) / weight)),
          up,
        );
  }
  checkFlight(given, wishes, decides, state, begins, top, flown);
  const [, , , , , , , x, y, z, a, b, c] = writeRoot(
    body,
    begins,
    state,
    1,
  );
  const { move, stretches, touches, exits, parted, stopped, end: until } = flown;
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
      start: {
        linear: { x, y, z },
        angular: {
          x: Math3.degrees(a),
          y: Math3.degrees(b),
          z: Math3.degrees(c),
        },
      },
    },
    report.findings,
  );
}

/** Take the attitude of the rest for one without a length, which turns nothing. */
function attitudeStart(
  report: IFindingReport,
  body: number,
  start: AutoMoviePhysicsFlight.IProps["start"],
): AutoMoviePhysicsFlight.IProps["start"] {
  const { x, y, z, w } = start.attitude;
  if (x * x + y * y + z * z + w * w > 0) return start;
  report.tell("range", null, "a nonzero start attitude quaternion", `Body ${body} states a start attitude of length 0. The attitude of its rest is taken.`, "Give a nonzero attitude quaternion.");
  return { ...start, attitude: { x: 0, y: 0, z: 0, w: 1 } };
}
