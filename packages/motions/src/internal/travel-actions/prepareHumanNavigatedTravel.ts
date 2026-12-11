import { AutoMovieEngineFilmTolerance, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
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

/** Query the prepared floor mesh and walk its one continuous route. */
export function prepareHumanNavigatedTravel(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.INavigate>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { mesh, from, to, ...window }: AutoMovieMotionHumanLocomotion.INavigate = context.params;
  const clock = prepareHumanTravelClock(context, window);
  if (!clock.success) return clock;
  const phases = clock.value;
  const read = AutoMovieMotionHumanNavigation.walkPath({ mesh, from, to });
  const opening: number = phases.time("move");
  const closing: number = phases.time("hold");
  const filmTime = context.offset + opening;
  const floor: IAutoMovieVector3 = {
    ...context.entry.posture.root,
    y: AutoMovieMotionHumanMeasure.prepareFloor(context.body)(context.entry.feet),
  };
  const path = read.value === null || read.value.type === "unavailable" ? undefined : read.value.route;
  function report(error: AutoMovieMotionHumanNavigation.PathError): IAutoMovieMotionError {
    const axis: string = error.path.replace(/^\$input\./, "");
    return {
      ...toHumanMotionError({
        kind: error.domain === "constraint" || axis === "path" || axis === "links" ? "parameter" : "reach",
        axis,
        value: error.value,
        reason: error.reason,
        fix: error.fix,
      }, error.location?.filmTime ?? filmTime, error.location?.point ?? floor, error.severity),
      source: error,
    };
  }
  const warnings: IAutoMovieMotionError[] = read.warnings?.map(report) ?? [];
  const errors: IAutoMovieMotionError[] = read.success ? [] : read.errors.map(report);
  if (path === undefined) return failed(holdEntry());
  if (AutoMovieEngineVector3.distance(floor, path.origin) > AutoMovieEngineFilmTolerance.SITE) {
    errors.push(toHumanMotionError({
      kind: "reach",
      axis: "from",
      value: path.origin,
      reason: "The accepted route begins away from the performer's entered floor point.",
      fix: "Plan from the performer's actual floor point.",
    }, filmTime, path.origin));
    return failed(holdEntry());
  }
  function prepareWalk(
    path: AutoMovieMotionHumanNavigation.IPath["waypoints"],
    source: IAutoMovieMotionHumanActionContext = context,
  ): ReturnType<typeof prepareLocomotion> {
    const [first, ...remaining] = path;
    if (first === undefined) throw new Error("A planned walk must retain its first waypoint.");
    return prepareLocomotion(source, { ...window, mode: "walk", path: [first, ...remaining] }, opening);
  }
  const planned = prepareWalk(path.waypoints);
  if (!planned.success) errors.push(...planned.errors);
  warnings.push(...(planned.warnings ?? []));
  if (planned.value === null) return failed(holdEntry());
  const complete = planned.value;
  const limited: boolean = opening + complete.end > closing;
  if (limited)
    errors.push(toHumanMotionError({
        kind: "parameter",
        axis: "seconds",
        value: closing - opening,
        feasible: { kind: "range", minimum: complete.end, maximum: null, unit: "s" },
        reason: "The walking route does not fit the authored movement window.",
        fix: "Allow at least the measured walking time or shorten the route.",
      }, filmTime, path.waypoints.at(-1)!));
  const prefix = limited
    ? prepareNavigationPrefix(path, closing - opening, (waypoints) => prepareWalk(waypoints, { ...context, notice: undefined }))
    : undefined;
  warnings.push(...(prefix?.warnings ?? []));
  const walk = limited ? prefix?.value : complete;
  if (walk === undefined) return failed(holdEntry());
  const placed = walk.place({ phases, start: "move", end: "hold" });
  if (!placed.success) errors.push(...placed.errors);
  warnings.push(...(placed.warnings ?? []));
  if (placed.value === null) return failed(holdEntry());
  const motion = AutoMovieMotionHumanAuthoring.prepareResult(context, {
    ...(errors.length === 0 ? { interrupts: TRAVEL_STAND_AT_END } : {}),
    phases: errors.length === 0 ? phases : { ...phases, events: () => [] },
    base: placed.value,
    parts: [],
  });
  warnings.push(...(motion.warnings ?? []));
  if (!motion.success) errors.push(...motion.errors);
  if (motion.success && errors.length === 0)
    return { success: true, value: motion.value, ...(warnings.length === 0 ? {} : { warnings }) };
  if (motion.value === null) return failed(null);
  const value = motion.value;
  return failed({
    ...value,
    ...(value.decisive === "arrive" ? { decisive: "routeLimit" } : {}),
    events: value.events.map((event) => event.name === "arrive" ? { ...event, name: "routeLimit" } : event),
  });

  function failed(
    value: IAutoMovieMotionHumanPrepared | null,
  ): IAutoMovieResult.IFailure<IAutoMovieMotionHumanPrepared | null, IAutoMovieMotionError> {
    return { success: false, value, errors, ...(warnings.length === 0 ? {} : { warnings }) };
  }

  function holdEntry(): IAutoMovieMotionHumanPrepared | null {
    const held = AutoMovieMotionHumanAuthoring.prepareResult(context, {
      interrupts: TRAVEL_STAND_AT_END,
      phases: { ...phases, events: () => [] },
      base: AutoMovieMotionHumanBase.entered(context, { phases, standing: true }),
      parts: [],
    });
    warnings.push(...(held.warnings ?? []));
    if (!held.success) errors.push(...held.errors);
    return held.value;
  }
}
