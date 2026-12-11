import { AutoMovieEngineFilmTolerance, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStep,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import {
  AutoMovieMotionHumanNavigation,
} from "../../authoring/AutoMovieMotionHumanNavigation";
import { AutoMovieMotionHumanMeasure } from "../../body/AutoMovieMotionHumanMeasure";
import type {
  AutoMovieMotionHumanLocomotion,
} from "../../locomotion/AutoMovieMotionHumanLocomotion";
import { prepareLocomotion } from "../step/prepareLocomotion";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";
import { prepareHumanTravelClock } from "./prepareHumanTravelClock";
import { prepareNavigationPrefix } from "./prepareNavigationPrefix";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { isHumanMotionAbort, type HumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/** Query the prepared floor mesh and walk its one continuous route. */
export function prepareHumanNavigatedTravel(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.INavigate>,
): IAutoMovieMotionHumanPrepared {
  const { mesh, from, to, ...window }: AutoMovieMotionHumanLocomotion.INavigate = context.params;
  const phases = prepareHumanTravelClock(context, window);
  const read = AutoMovieMotionHumanNavigation.walkPath({ mesh, from, to });
  const opening: number = phases.time("move");
  const closing: number = phases.time("hold");
  const filmTime = context.offset + opening;
  const floor: IAutoMovieVector3 = {
    ...context.entry.posture.root,
    y: AutoMovieMotionHumanMeasure.prepareFloor(context.body)(context.entry.feet),
  };
  const path = read.value.type === "unavailable" ? undefined : read.value.route;
  function report(error: AutoMovieMotionHumanNavigation.PathError): void {
    const axis = error.path.replace(/^\$input\./, "");
    context.notice?.(toHumanMotionError({
      kind: error.domain === "constraint" || axis === "path" || axis === "links" ? "parameter" : "reach",
      axis,
      value: error.value,
      reason: error.reason,
      fix: error.fix,
    }, filmTime, error.location?.point ?? floor, error.severity));
  }
  for (const warning of read.warnings ?? []) report(warning);
  if (!read.success) for (const error of read.errors) report(error);
  if (path === undefined) return holdEntry();
  if (AutoMovieEngineVector3.distance(floor, path.origin) > AutoMovieEngineFilmTolerance.SITE) {
    context.notice?.(toHumanMotionError({
      kind: "reach",
      axis: "from",
      value: path.origin,
      reason: "The accepted route begins away from the performer's entered floor point.",
      fix: "Plan from the performer's actual floor point.",
    }, filmTime, path.origin));
    return holdEntry();
  }
  function prepareWalk(
    path: AutoMovieMotionHumanNavigation.IPath["waypoints"],
    source: IAutoMovieMotionHumanActionContext = context,
  ): IAutoMovieMotionHumanStep.IPreparedLocomotion {
    const [first, ...remaining] = path;
    if (first === undefined) throw new Error("A planned walk must retain its first waypoint.");
    return prepareLocomotion(source, { ...window, mode: "walk", path: [first, ...remaining] }, opening);
  }
  try {
    const complete = prepareWalk(path.waypoints);
    const limited: boolean = opening + complete.end > closing;
    if (limited)
      context.notice?.(toHumanMotionError({
        kind: "parameter",
        axis: "seconds",
        value: closing - opening,
        feasible: { kind: "range", minimum: complete.end, maximum: null, unit: "s" },
        reason: "The walking route does not fit the authored movement window.",
        fix: "Allow at least the measured walking time or shorten the route.",
      }, filmTime, path.waypoints.at(-1)!));
    const walk = limited
      ? prepareNavigationPrefix(path, closing - opening, (waypoints) => prepareWalk(waypoints, { ...context, notice: undefined }))
      : complete;
    if (walk === undefined) return holdEntry();
    const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: TRAVEL_STAND_AT_END,
      phases,
      base: walk.place({ phases, start: "move", end: "hold" }),
      parts: [],
    });
    if (read.success && !limited) return motion;
    return {
      ...motion,
      ...(motion.decisive === "arrive" ? { decisive: "routeLimit" } : {}),
      events: motion.events.map((event) => event.name === "arrive" ? { ...event, name: "routeLimit" } : event),
    };
  } catch (error: unknown) {
    if (!(isHumanMotionAbort(error)) || error.structural) throw error;
    function record(refusal: HumanMotionAbort, time: number, point: IAutoMovieVector3): void {
      context.notice?.(toHumanMotionError(refusal, time, point));
    }
    if (error.findings !== undefined)
      for (const finding of error.findings)
        record(finding.refusal, finding.time ?? filmTime, finding.point ?? path.origin);
    else record(error, filmTime, path.origin);
    return holdEntry();
  }

  function holdEntry(): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      interrupts: TRAVEL_STAND_AT_END,
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases, standing: true }),
      parts: [],
    });
  }
}
