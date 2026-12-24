import { AutoMovieGeometryVector3 as Vector } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsFlightTiming } from "../../services/AutoMoviePhysicsFlightTiming";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import type { IFlightAim } from "./IFlightAim";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTime } from "./IFlightTime";
import { aimFlight } from "./aimFlight";
import { findForcedTime } from "./findForcedTime";
import { keepLaterWishes } from "./keepLaterWishes";
import { prepareFlightCase } from "./prepareFlightCase";

/** Find how long a body flies to its last place. */
export function timeFlight(
  props: AutoMoviePhysicsFlightTiming.IProps,
): IAutoMovieStagingResult<AutoMoviePhysicsFlightTiming.ITime, AutoMoviePhysicsFlightTiming.ITime> {
  const report: IFindingReport = createFindingReport(
    "AutoMoviePhysicsFlightTiming.time",
  );
  const { body: { body }, start, begins } = props;
  const wishes: readonly AutoMoviePhysicsFlight.IWish[] = keepLaterWishes(
    report,
    props.wishes,
    begins,
  );
  // How long it lasts is not known yet, so forces are taken as changing at every second.
  const given: IFlightCase = prepareFlightCase(
    report,
    { ...props, solids: [] },
    begins,
    Infinity,
  );
  // A place with a second is no question of the time. An attitude decides where the root lies.
  const open: readonly AutoMoviePhysicsFlight.IWish[] = wishes.filter(
    (wish) => wish.type !== "place" || wish.second === null,
  );
  if (!open.some(({ type }) => type === "place")) {
    const stated: number = Math.max(
      0,
      ...wishes.map((wish) => (wish.type === "place" && wish.second !== null ? wish.second - begins : 0)),
    );
    if (stated > 0)
      return answerWith({ least: stated, most: stated, prefers: stated }, report.findings);
    const height = open.find((wish) => wish.type === "height");
    const weight: number = Vector.length(given.gravity);
    const prefers: number = height && height.above > 0 && weight > 0
      ? 2 * Math.sqrt((2 * height.above) / weight)
      : ASSUMED;
    report.tell(
      "missing",
      [body, prefers],
      "a place that it gets to",
      `Nothing tells where the flight of body ${body} ends. ${prefers} seconds are assumed${prefers === ASSUMED ? "" : ", after which it is as high as at its begin"}.`,
      "State the place that it gets to, or the second at which the flight ends.",
    );
    return answerWith({ least: 0, most: Infinity, prefers }, report.findings);
  }
  const { state, time: found }: IFlightAim = aimFlight(
    given,
    start,
    open,
    begins,
  );
  let time: IFlightTime | null = found;
  if (!time) {
    // A given speed under forces that depend on the state. The time without them is the first guess.
    const { time: free }: IFlightAim = aimFlight(
      { ...given, report: report.open(), outside: null },
      start,
      open,
      begins,
    );
    const last = open.filter((wish) => wish.type === "place").at(-1)!;
    time =
      findForcedTime(given, state, begins, last, free && free.prefers > 0 && free.prefers < Infinity ? free.prefers : ASSUMED);
  }
  const { least, most, prefers } = time;
  return answerWith({ least, most, prefers }, report.findings);
}

/** Seconds of a flight of which nothing tells how long it lasts. A guess, which the finding names. */
const ASSUMED: number = 1;
