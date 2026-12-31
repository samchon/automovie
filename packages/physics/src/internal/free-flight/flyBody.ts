import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieStagingResult,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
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
import { estimateDrift } from "./estimateDrift";
import { extendWays } from "./extendWays";
import { fallFreely } from "./fallFreely";
import { judgeDrift } from "./judgeDrift";
import { keepLaterWishes } from "./keepLaterWishes";
import { keepSteps } from "./keepSteps";
import { keepTolerance } from "./keepTolerance";
import { prepareArc } from "./prepareArc";
import { prepareFlightCase } from "./prepareFlightCase";
import { readTop } from "./readTop";
import { tellEstimate } from "./tellEstimate";
import { walkFlight } from "./walkFlight";
import { withFlightScratch } from "./withFlightScratch";
import { writeFlightPieces } from "./writeFlightPieces";
import { writeRoot } from "./writeRoot";

/**
 * Find the begin that the wishes ask for, and follow the body from there.
 *
 * What cannot be done is told, and the nearest flight that was found is given.
 */
export function flyBody(
  props: AutoMoviePhysicsFlight.IProps,
  work?: IAutoMovieWorkObserver,
): IAutoMovieStagingResult<AutoMoviePhysicsFlight.IFlight, AutoMoviePhysicsFlight.IFlight> {
  return withFlightScratch(work, (allocate) => follow(props, work, allocate));
}

/** The pose buffer belongs to the request and is shared by every trial. */
function follow(
  props: AutoMoviePhysicsFlight.IProps,
  work: IAutoMovieWorkObserver | undefined,
  allocate: (length: number) => Float64Array,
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
  const known: IFlightCase = prepareFlightCase(report, props, begins, end, work, allocate);
  const wishes: readonly AutoMoviePhysicsFlight.IWish[] = lasts
    ? keepLaterWishes(report, props.wishes, begins)
    : [];
  const { flight: aimed, given: aiming, estimate: aimedBy, bound: aimBound } = keepTolerance<IFlightAim>(
    known,
    (one) => aimFlight(one, start, wishes, begins),
    (one) => one,
  );
  const { arrival, sway } = aimed;
  const given: IFlightCase = { ...aiming, sway };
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

  let rebound: ReturnType<typeof aimBounce> = null;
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
      rebound = bounced;
      ({ state } = bounced);
      decides = { ...decides, speed: [...decides.speed, touch.statement] };
      if (bounced.several && !chosen.includes("speed"))
        chosen = ["speed", ...chosen];
    }
  }

  // A bounce has another begin than the free flight that was aimed.
  const begin: Float64Array = state;
  const followed: readonly IFlightWay[] | null = begin === aimed.state ? aimed.ways : null;
  const walk = (one: IFlightCase): IFlown => {
    if (lasts && !one.outside && one.meets.length === 0)
      return freeMovement(one, begin, begins, end);
    const trial = rebound?.trial;
    if (trial && rebound?.state === begin && trial.flight.until === end &&
        trial.flight.end === end && one.fineness === given.fineness) {
      one.report.join(trial.report);
      return trial.flight;
    }
    return walkFlight(one, begin, begins, end, one.fineness === given.fineness ? followed : null);
  };
  // What the steps leave open belongs to the walk that takes them, and is dropped with it.
  const told: IFindingReport = report.open();
  if (followed) {
    told.join(aimed.strains);
    tellEstimate(told, number, aimedBy);
  }
  const { flight: free, given: stepping, estimate, bound } = keepTolerance<IFlown>(
    { ...given, report: told },
    walk,
    // What the aim followed was measured there.
    ({ free: ways }) => ({ state: begin, sway, ways: followed && ways.every((way, i) => way === followed[i]) ? null : ways }),
  );
  tellEstimate(told, number, estimate);
  const { flight: flown, given: walked } = keepSteps({ ...stepping, report }, free, told, walk, bound ?? aimBound);
  const { body, fall = walked.gravity } = walked;
  let top: number = 0;
  const weight: number = AutoMovieGeometryVector3.length(fall);
  if (weight > 0 && height) {
    // The height is that of the free flight, whatever it meets on the way up.
    const up: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(fall, -1 / weight);
    const rise: number = state[7] * up.x + state[8] * up.y + state[9] * up.z;
    const until: number = Math.max(end, begins + (2 * rise) / weight);
    if (walked.outside === null) top = rise > 0 ? (rise / weight) * (rise / 2) : 0;
    else {
      const rises: readonly IFlightWay[] = followed ? extendWays(walked, followed, until) : fallFreely(walked, state, begins, until);
      top = readTop(rises, up);
      // What was followed before was measured there.
      if (rises !== followed) tellEstimate(report, number, judgeDrift(walked, rises, estimateDrift(walked, state, rises)).estimate);
    }
  }
  checkFlight(walked, wishes, decides, state, begins, top, flown);
  const [, , , , , , , x, y, z, a, b, c] = writeRoot(
    body,
    begins,
    state,
    1,
  );
  const { move, stretches, touches, exits, parted, stopped, end: until } = flown;
  if (flown.uncertainFit && report.once("flight-fit"))
    report.tell(
      "undecided", [number, begins, until], "a bound on movement between the fitted endpoints",
      `The rates of body ${number} leave the error between stored poses undecided.`,
      "Give the body or its carrier a movement with bounded rates.",
      [], "warning",
    );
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
          x: AutoMovieGeometryMath.degrees(a),
          y: AutoMovieGeometryMath.degrees(b),
          z: AutoMovieGeometryMath.degrees(c),
        },
      },
    },
    report.findings,
  );
}

/** Write one known gravity arc. The usual writer still cuts at shape and attitude boundaries. */
function freeMovement(
  { body, gravity, sway, distance, angle, work }: IFlightCase,
  state: Float64Array,
  start: number,
  end: number,
): IFlown {
  work?.debit("attempts");
  work?.debit("operations");
  const arc = prepareArc({
    state, start, end, sway,
    pull: [gravity.x, gravity.y, gravity.z],
    twist: [0, 0, 0],
  });
  const ways = [arc];
  let uncertainFit = false;
  const move = writeFlightPieces(body, ways, distance, angle, () => { uncertainFit = true; });
  return {
    move,
    uncertainFit,
    ways,
    free: ways,
    marks: [{ outside: null, sway, support: -1, ride: -1, passed: [], holder: -1, event: null }],
    stretches: [{ kind: "flies", solid: null, interval: { start, end } }],
    touches: [],
    exits: [],
    parted: [],
    stopped: null,
    stepped: false,
    first: -1,
    deep: 0,
    until: end,
    end,
  };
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
