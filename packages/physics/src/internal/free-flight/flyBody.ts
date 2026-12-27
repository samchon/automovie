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
  const { body: { body: number }, start: rawStart, tolerance } = props;
  const start: AutoMoviePhysicsFlight.IProps["start"] = sanitizeStart(
    report,
    number,
    rawStart,
  );
  const { start: begins } = props.interval;
  const lasts: boolean = Number.isFinite(begins) &&
    Number.isFinite(props.interval.end) &&
    props.interval.end > begins;
  const safeBegins: number = Number.isFinite(begins) ? begins : 0;
  const end: number = lasts ? props.interval.end : safeBegins;
  if (!lasts)
    report.tell("range", [begins, props.interval.end], "finite interval endpoints with end behind begin", `The flight of body ${number} begins at second ${begins} and ends at ${props.interval.end}. The body stands at its begin.`, "Give the flight finite endpoints with end after begin.");
  const known: IFlightCase = prepareFlightCase(report, props, safeBegins, end);
  const wishes: readonly AutoMoviePhysicsFlight.IWish[] = lasts
    ? keepLaterWishes(report, props.wishes, safeBegins)
    : [];
  const aimed: IFlightAim = aimFlight(known, start, wishes, safeBegins);
  const { arrival, sway } = aimed;
  const given: IFlightCase = { ...known, sway };
  let { state, decides, chosen } = aimed;
  const places = wishes.filter((wish) => wish.type === "place");
  const last = places.find(({ second }) => second !== null) ??
    places[places.length - 1];
  // The timing does not know the end, so its flights may differ by the time that counts as met.
  if (last && arrival !== null && safeBegins + arrival > end + tolerance.time)
    report.tell("range", [last.statement, safeBegins + arrival, end], `an arrival up to second ${end}`, `Body ${number} gets to its last place at second ${safeBegins + arrival}, and the flight ends at ${end}, on the way.`, "Let the flight last as long as its timing says, or state the second of the arrival.", [last.statement]);

  const touch = wishes.find((wish) => wish.type === "touch");
  if (touch && last && arrival !== null && start.velocity === null) {
    const bounced = aimBounce(
      given,
      state,
      safeBegins,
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

  const flown: IFlown = walkFlight(given, state, safeBegins, end);
  const { body, gravity } = given;
  let top: number = 0;
  const weight: number = Vector.length(gravity);
  if (weight > 0 && wishes.some(({ type }) => type === "height")) {
    // The height is that of the free flight, whatever it meets on the way up.
    const up: IAutoMovieVector3 = Vector.scale(gravity, -1 / weight);
    const rise: number = state[7] * up.x + state[8] * up.y + state[9] * up.z;
    top = readTop(
      fallFreely(given, state, safeBegins, Math.max(end, safeBegins + (2 * rise) / weight)),
      up,
    );
  }
  checkFlight(given, wishes, decides, state, safeBegins, top, flown);
  const [, , , , , , , x, y, z, a, b, c] = writeRoot(
    body,
    safeBegins,
    state,
    1,
  );
  const { move, stretches, touches, exits, parted, stopped, end: until } = flown;
  return answerWith(
    {
      pieces: {
        body: number,
        interval: { start: safeBegins, end: until },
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

function isFiniteVec(v: IAutoMovieVector3): boolean {
  return Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
}

function sanitizeStart(
  report: IFindingReport,
  body: number,
  start: AutoMoviePhysicsFlight.IProps["start"],
): AutoMoviePhysicsFlight.IProps["start"] {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const placeOk: boolean = isFiniteVec(start.place);
  if (!placeOk)
    report.tell("range", null, "a finite start place", `Body ${body} states a non-finite start place. The origin is taken.`, "Give finite start place coordinates.");
  const att = start.attitude;
  const attNormSq: number = att.x * att.x +
    att.y * att.y +
    att.z * att.z +
    att.w * att.w;
  const attOk: boolean =
    Number.isFinite(att.x) &&
    Number.isFinite(att.y) &&
    Number.isFinite(att.z) &&
    Number.isFinite(att.w) &&
    attNormSq > 0;
  if (!attOk)
    report.tell("range", null, "a finite nonzero start attitude quaternion", `Body ${body} states a non-finite or zero start attitude. Identity attitude is taken.`, "Give a finite nonzero attitude quaternion.");
  const velOk: boolean = start.velocity === null || isFiniteVec(start.velocity);
  if (!velOk)
    report.tell("range", null, "a finite start velocity or null", `Body ${body} states a non-finite start velocity. Zero velocity is taken.`, "Give finite velocity components or null.");
  const turnOk: boolean = start.turning === null || isFiniteVec(start.turning);
  if (!turnOk)
    report.tell("range", null, "a finite start angular velocity or null", `Body ${body} states a non-finite start turning speed. Zero turning speed is taken.`, "Give finite turning components or null.");
  if (placeOk && attOk && velOk && turnOk) return start;
  return {
    place: placeOk ? start.place : zero,
    attitude: attOk ? start.attitude : still,
    velocity: velOk ? start.velocity : zero,
    turning: turnOk ? start.turning : zero,
  };
}
