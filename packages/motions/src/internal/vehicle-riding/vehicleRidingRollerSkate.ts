import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";
import type { AutoMovieMotionHumanVehicleRiding } from "../../carrier/AutoMovieMotionHumanVehicleRiding";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * Push left, push right, then coast or brake on two worn roller skates.
 */
export function vehicleRidingRollerSkate(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.IRollerSkate>,
): IAutoMovieMotionHumanPrepared {
  const { leftPush, rightPush, coast, crouch, ...route }: AutoMovieMotionHumanVehicleRiding.IRollerSkate = context.params;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "leftPush",
        length: HumanMotionBound.above(
          "leftPush",
          leftPush,
          0,
          "s",
        ),
        fixed: true,
      },
      {
        name: "rightPush",
        length: HumanMotionBound.above(
          "rightPush",
          rightPush,
          0,
          "s",
        ),
        fixed: true,
      },
      {
        name: "coast",
        length: HumanMotionBound.above("coast", coast, 0, "s"),
        fixed: true,
      },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.glide(context, {
      phases,
      on: {
        type: "runner",
        ...route,
        start: "start",
        end: "end",
        strokes: [
          { side: "left", start: "leftPush", end: "rightPush" },
          { side: "right", start: "rightPush", end: "coast" },
        ],
      },
      ...(crouch === undefined ? {} : { crouch }),
    }),
    parts: [],
    decisive: "leftPush",
  });
}
