import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionClock } from "@automovie/interface";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { motionClock } from "../phase-clock/motionClock";
import type { IHumanTouchClockPhrase } from "./IHumanTouchClockPhrase";
import type { IHumanTouchClockContact } from "./IHumanTouchClockContact";

/** Time the phrase on Phases and retain the published contact event names. */
export function prepareHumanTouchClockPhrase(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanTouchClockPhrase,
): IHumanTouchClockContact {
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    manner: props.manner,
    phases: [
      { name: "approach", length: props.reach, fixed: props.fixed },
      { name: "ready", length: 0 },
      { name: "strokeStart", length: props.stroke ?? 0, fixed: props.fixed },
      { name: "stroke", length: 0 },
      {
        name: "strokeEnd",
        length: props.hold,
        still: props.fixed !== true,
        fixed: props.fixed,
      },
      { name: "relax", length: props.reach, fixed: props.fixed },
    ],
  });
  const instants: IAutoMovieMotionClock["instants"] =
    phases.clock.instants.filter((instant) => instant.name !== "approach");
  return {
    ...motionClock(
      phases.end,
      props.contactEvents === true
        ? [
            ...instants,
            { name: "contact", time: phases.clock.time("ready") },
            { name: "part", time: phases.clock.time("relax") },
          ]
        : instants,
    ),
    ...(phases.uses === undefined ? {} : { variations: phases.uses }),
  };
}
