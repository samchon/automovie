import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import type {
  AutoMovieMotionHumanLocomotion,
} from "../../locomotion/AutoMovieMotionHumanLocomotion";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import { TRAVEL_STAND_AT_END } from "./TRAVEL_STAND_AT_END";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";

/** Plan both route legs and hold the intermediate stance until departure. */
export function prepareHumanRouteWithStop(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLocomotion.IRouteWithStop>,
): IAutoMovieMotionHumanPrepared {
  const { stop, firstSeconds, secondSeconds, ...route }: AutoMovieMotionHumanLocomotion.IRouteWithStop =
    context.params;
  AutoMovieMotionHumanRefusal.Bound.above(
    "firstSeconds",
    firstSeconds,
    0,
    "s",
  );
  AutoMovieMotionHumanRefusal.Bound.above(
    "secondSeconds",
    secondSeconds,
    0,
    "s",
  );
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "first" | "resume" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "first", length: firstSeconds, fixed: true, event: false },
      { name: "resume", length: secondSeconds, fixed: true },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    interrupts: TRAVEL_STAND_AT_END,
    decisive: "arrive",
    phases,
    base: AutoMovieMotionHumanBase.travel(context, {
      ...route,
      phases,
      start: "start",
      end: "end",
      pass: { target: stop, time: "resume" },
    }),
    parts: [],
  });
}
