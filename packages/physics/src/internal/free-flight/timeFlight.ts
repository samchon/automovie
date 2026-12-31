import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsFlightTiming } from "../../services/AutoMoviePhysicsFlightTiming";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import type { IFlightAim } from "./IFlightAim";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightSpan } from "./IFlightSpan";
import type { IFlightWay } from "./IFlightWay";
import { aimFlight } from "./aimFlight";
import { boundPass } from "./boundPass";
import { boundRetreat } from "./boundRetreat";
import { boundReturn } from "./boundReturn";
import { checkFlightTolerance } from "./checkFlightTolerance";
import { checkShapeTimes } from "./checkShapeTimes";
import { fallFreely } from "./fallFreely";
import { keepLaterWishes } from "./keepLaterWishes";
import { keepTolerance } from "./keepTolerance";
import { prepareFlightCase } from "./prepareFlightCase";
import { readEvenWeight } from "./readEvenWeight";
import { readFlightMass } from "./readFlightMass";
import { tellEstimate } from "./tellEstimate";
import { timeReturn } from "./timeReturn";

/** Find how long a body flies to its last place. */
export function timeFlight(
  props: AutoMoviePhysicsFlightTiming.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsFlightTiming.ITime, AutoMoviePhysicsFlightTiming.ITime> {
  const report: IFindingReport = createFindingReport(
    "AutoMoviePhysicsFlightTiming.time",
  );
  const { body: { body }, start, begins, gravity, outside } = props;
  const wishes: readonly AutoMoviePhysicsFlight.IWish[] = keepLaterWishes(
    report,
    props.wishes,
    begins,
  );
  // A place with a second is no question of the time. An attitude decides where the root lies.
  let stated: number = 0;
  let height: AutoMoviePhysicsFlight.IWishHeight | undefined;
  let place: AutoMoviePhysicsFlight.IWishPlace | undefined;
  for (const wish of wishes) {
    if (wish.type === "height") height ??= wish;
    if (wish.type !== "place") continue;
    if (wish.second === null) place = wish;
    else stated = Math.max(stated, wish.second - begins);
  }
  if (place) {
    const open = stated === 0 ? wishes : wishes.filter(
      (wish) => wish.type !== "place" || wish.second === null,
    );
    const given: IFlightCase = prepareFlightCase(report, { ...props, solids: [] }, begins, Infinity);
    const target = place.at;
    const { least, most, prefers } = follow<IFlightAim>(given, (one) => aimFlight(one, start, open, begins),
      start.velocity
        ? ({ arrival, nearest, sway }, span) => arrival !== null &&
          boundPass(span, given.body, target, begins + arrival, props.tolerance.time, given.near, nearest?.distance) &&
          (nearest?.through === undefined || span.to !== nearest.searched[nearest.searched.length - 1]!.end ||
            boundRetreat({ ...given, sway }, target, span, nearest.through, nearest.distance, begins + arrival))
        : undefined).time!;
    return answerWith({ least, most, prefers }, report.findings);
  }
  // A stated second is the time under any force, so neither a force nor the mass is read.
  if (stated > 0) {
    checkGiven();
    return answerWith({ least: stated, most: stated, prefers: stated }, report.findings);
  }
  const { seconds, isBack }: IAssumed = rise(height);
  report.tell(
    "missing",
    [body, seconds],
    "a place that it gets to",
    `Nothing tells where the flight of body ${body} ends. ${seconds} seconds are assumed${isBack ? ", after which it is as high as at its begin" : ""}.`,
    "State the place that it gets to, or the second at which the flight ends.",
  );
  return answerWith({ least: 0, most: Infinity, prefers: seconds }, report.findings);

  /** Keep the flight that is aimed within the tolerance, and tell what its time leaves open. */
  function follow<Aim extends IFlightAim>(
    given: IFlightCase,
    fly: (given: IFlightCase) => Aim,
    returns?: (flight: Aim, span: IFlightSpan) => boolean,
  ): Aim {
    let known: boolean = true;
    const { flight, estimate } = keepTolerance<Aim>(given, fly,
      (one) => one.nearest ? { ...one, ways: one.nearest.searched } : one, returns && ((one, span) => {
      known &&= returns(one, span);
    }));
    // The time is that of this one flight, so what its forces leave open counts for the time too.
    report.join(flight.strains);
    tellEstimate(report, body, estimate);
    if (!estimate && !known)
      report.tell(
        "undecided",
        [body, props.tolerance.time],
        "an arrival within the stated tolerance of time",
        flight.nearest
          ? `The error in the place of body ${body} leaves open when it comes nearest to its target.`
          : place
          ? `The error in the place of body ${body} leaves open when it first reaches its target.`
          : `The error in the place of body ${body} leaves open when it first returns to its starting height.`,
        "State the second at which the flight ends, or allow more error in time.",
        [],
        "warning",
      );
    const missed: number = (flight.miss * given.distance) / given.near;
    if (missed > 1)
      report.tell(
        "undecided",
        [body, missed],
        "a time whose flight meets its wishes",
        `No begin was found with which body ${body} meets its wishes under the forces that act on it. The time is that of the best one, which misses them by ${missed.toPrecision(4)} times what counts as met.`,
        "Let the forces change more slowly, or ask for another place.",
      );
    return flight;
  }

  /**
   * The time after which a body that rises to the stated height is back at that of its begin.
   *
   * The weight and even forces give it by a formula, in which only what they pull against the height counts. Where a force changes, the
   * flight is aimed at the height and followed until it is back. A speed of the begin that is given decides it instead of the height.
   * A flight that never is back leaves the assumed time to the weight.
   */
  function rise(wish: AutoMoviePhysicsFlight.IWishHeight | undefined): IAssumed {
    const above: number = wish?.above ?? 0;
    const weight: number = AutoMovieGeometryVector3.length(gravity);
    const up: IAutoMovieVector3 = weight === 0 ? gravity : AutoMovieGeometryVector3.scale(gravity, -1 / weight);
    /** Speed against the weight at a begin that is given. */
    const leaves: number | null = start.velocity && AutoMovieGeometryVector3.dot(start.velocity, up);
    const fall = (pull: IAutoMovieVector3, isBack: boolean): IAssumed => {
      const size: number = -AutoMovieGeometryVector3.dot(pull, up);
      return above > 0 && size > 0 && (leaves === null || leaves > 0)
        ? { seconds: 2 * (leaves === null ? Math.sqrt((2 * above) / size) : leaves / size), isBack }
        : { seconds: ASSUMED, isBack: false };
    };
    if (!outside || !wish || above <= 0) {
      checkGiven();
      return fall(gravity, true);
    }
    const { mass, need } = readFlightMass(report, props.body, true);
    const even: IAutoMovieVector3 | null = readEvenWeight(gravity, outside, mass, begins, Infinity);
    if (even || weight === 0) {
      checkGiven();
      if (even) need();
      return fall(even ?? gravity, even !== null);
    }
    need();
    const given: IFlightCase = prepareFlightCase(report, { ...props, body: { ...props.body, mass }, solids: [] }, begins, Infinity);
    const { back } = follow<IReturning>(given, (one) => {
      const aim: IFlightAim = aimFlight(one, start, wishes, begins);
      const own: IFlightCase = { ...one, report: aim.strains, sway: aim.sway };
      // A begin that is given needs no aim, so nothing has followed it yet.
      const ways: readonly IFlightWay[] | null = aim.ways ??
        (leaves !== null && leaves > 0 ? fallFreely(own, aim.state, begins, begins + (2 * leaves) / weight) : null);
      const found: ReturnType<typeof timeReturn> = ways && !one.report.left.has(wish.statement) ? timeReturn(own, ways, up) : null;
      return found ? { ...aim, ways: found.ways, back: found.seconds } : { ...aim, back: null };
    }, ({ back, state, ways }, span) => back === null || !ways ||
      boundReturn(span, state, up, begins + back, props.tolerance.time, ways[ways.length - 1]!.end));
    return back === null ? fall(gravity, false) : { seconds: back, isBack: true };
  }

  /** Tell what is wrong with what no flight reads. */
  function checkGiven(): void {
    checkFlightTolerance(report, props.tolerance);
    checkShapeTimes(report, body, props.body.shape);
  }
}

/** A time that is assumed, and whether the body is back at the height of its begin by then. */
interface IAssumed {
  readonly seconds: number;
  readonly isBack: boolean;
}

/** A flight that is aimed at a height, and the seconds after which it is back at that of its begin. */
interface IReturning extends IFlightAim {
  readonly back: number | null;
}

/**
 * Fixed film-second fallback (`1 s`) used only when no place, end second, or
 * height+gravity sets a physical time scale; always reported via a `"missing"`
 * finding in `report.tell`.
 */
const ASSUMED: number = 1;
