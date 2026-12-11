import { AutoMovieEngineFilmTolerance, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import {
  AutoMovieMotionHumanNavigation,
} from "../../authoring/AutoMovieMotionHumanNavigation";
import { AutoMovieMotionHumanMeasure } from "../../body/AutoMovieMotionHumanMeasure";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type {
  AutoMovieMotionHumanLocomotion,
} from "../../locomotion/AutoMovieMotionHumanLocomotion";
import { HumanMotionRefusals } from "../human-refusal-diagnostics/HumanMotionRefusals";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";
import { prepareHumanTravelAction } from "./prepareHumanTravelAction";
import { prepareHumanTravelClock } from "./prepareHumanTravelClock";

/** Query the prepared floor mesh and walk its one continuous route. */
export function prepareHumanNavigatedTravel(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.INavigate>,
): IAutoMovieMotionHumanPrepared {
  const { mesh, from, to, ...window }: AutoMovieMotionHumanLocomotion.INavigate = context.params;
  const phases = prepareHumanTravelClock(context, window);
  const read = AutoMovieMotionHumanNavigation.walkPath({ mesh, from, to });
  const filmTime = context.offset + phases.time("move");
  const floor: IAutoMovieVector3 = {
    ...context.entry.posture.root,
    y: AutoMovieMotionHumanMeasure.prepareFloor(context.body)(context.entry.feet),
  };
  const path = read.success ? read.value : read.value.type === "partial" ? read.value.path : undefined;
  function report(error: AutoMovieMotionHumanNavigation.PathError): void {
    const axis = error.path.replace(/^\$input\./, "");
    context.notice?.({
      kind: error.domain === "constraint" || axis === "path" || axis === "links" ? "parameter" : "reach",
      axis,
      value: error.value,
      reason: error.reason,
      fix: error.fix,
    }, { filmTime, point: error.location?.point ?? floor }, error.severity);
  }
  for (const warning of read.warnings ?? []) report(warning);
  if (!read.success) for (const error of read.errors) report(error);
  if (path === undefined) return holdEntry();
  if (AutoMovieEngineVector3.distance(floor, path.origin) > AutoMovieEngineFilmTolerance.SITE) {
    context.notice?.({
      kind: "reach",
      axis: "from",
      value: path.origin,
      reason: "The accepted route begins away from the performer's entered floor point.",
      fix: "Plan from the performer's actual floor point.",
    }, { filmTime, point: path.origin }, "error");
    return holdEntry();
  }
  function travel(waypoints: AutoMovieMotionHumanNavigation.IPath["waypoints"]): IAutoMovieMotionHumanPrepared {
    return prepareHumanTravelAction({
      ...context,
      params: { ...window, mode: "walk", path: waypoints },
    }, phases);
  }
  if (read.success) return travel(path.waypoints);
  try {
    const motion = travel(path.waypoints);
    return {
      ...motion,
      ...(motion.decisive === "arrive" ? { decisive: "routeLimit" } : {}),
      events: motion.events.map((event) => event.name === "arrive" ? { ...event, name: "routeLimit" } : event),
    };
  } catch (error: unknown) {
    if (!(error instanceof AutoMovieMotionHumanRefusal) || error.structural) throw error;
    function record(refusal: IAutoMovieMotionHumanRefusal, time: number, point: IAutoMovieVector3): void {
      context.notice?.(refusal, { filmTime: time, point }, "error");
    }
    if (error instanceof HumanMotionRefusals)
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
