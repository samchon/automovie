import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPrepared } from "@automovie/interface";
import { AutoMovieMotionHumanPhases, AutoMovieMotionHumanAuthoring, AutoMovieMotionHumanBase } from "../../authoring/index";
import { AutoMovieMotionHumanRefusal } from "../../law/index";

import type { AutoMovieMotionHumanVehicleRiding } from "../../carrier/AutoMovieMotionHumanVehicleRiding";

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
        length: AutoMovieMotionHumanRefusal.Bound.above(
          "leftPush",
          leftPush,
          0,
          "s",
        ),
        fixed: true,
      },
      {
        name: "rightPush",
        length: AutoMovieMotionHumanRefusal.Bound.above(
          "rightPush",
          rightPush,
          0,
          "s",
        ),
        fixed: true,
      },
      {
        name: "coast",
        length: AutoMovieMotionHumanRefusal.Bound.above(
          "coast",
          coast,
          0,
          "s",
        ),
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
