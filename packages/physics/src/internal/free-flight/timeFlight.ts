import { AutoMovieGeometryVector3 as Vector } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMoviePhysicsFlight } from "../../services/AutoMoviePhysicsFlight";
import type { AutoMoviePhysicsFlightTiming } from "../../services/AutoMoviePhysicsFlightTiming";
import type { IFindingReport } from "../findings/IFindingReport";
import { answerWith } from "../findings/answerWith";
import { createFindingReport } from "../findings/createFindingReport";
import type { IFlightCase } from "./IFlightCase";
import { aimFlight } from "./aimFlight";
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
  const inputs = { ...props, solids: [] };
  // A place with a second is no question of the time. An attitude decides where the root lies.
  let stated: number = 0;
  let height: AutoMoviePhysicsFlight.IWishHeight | undefined;
  let aims: boolean = false;
  for (const wish of wishes) {
    if (wish.type === "height") height ??= wish;
    if (wish.type !== "place") continue;
    if (wish.second === null) aims = true;
    else stated = Math.max(stated, wish.second - begins);
  }
  if (aims) {
    const open = stated === 0 ? wishes : wishes.filter(
      (wish) => wish.type !== "place" || wish.second === null,
    );
    const given: IFlightCase = prepareFlightCase(report, inputs, begins, Infinity);
    const { least, most, prefers } = aimFlight(
      given,
      start,
      open,
      begins,
    ).time!;
    return answerWith({ least, most, prefers }, report.findings);
  }
  const gravity = prepareFlightCase(report, inputs, begins, Infinity, true);
  if (stated > 0)
    return answerWith({ least: stated, most: stated, prefers: stated }, report.findings);
  const weight: number = Vector.length(gravity);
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

/**
 * Fixed film-second fallback (`1 s`) used only when no place, end second, or
 * height+gravity sets a physical time scale; always reported via a `"missing"`
 * finding in `report.tell`.
 */
const ASSUMED: number = 1;
