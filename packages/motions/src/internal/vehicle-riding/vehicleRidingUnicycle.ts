import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";
import type { AutoMovieMotionHumanVehicleRiding } from "../../carrier/AutoMovieMotionHumanVehicleRiding";
import { plants } from "./plants";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * Carry a seated unicyclist on its saddle, with both balls of the feet on
 * the live pedals. The cycle and its balance come from the authored carrier.
 */
export function vehicleRidingUnicycle(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleRiding.IUnicycle>,
): IAutoMovieMotionHumanPrepared {
  const { duration, pedals, ...seat }: AutoMovieMotionHumanVehicleRiding.IUnicycle = context.params;
  AutoMovieMotionHumanEntry.base(context, ["seated"]);
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "pedal",
        length: HumanMotionBound.above(
          "duration",
          duration,
          0,
          "s",
        ),
        fixed: true,
      },
    ],
  });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.ride(context, {
      ...seat,
      phases,
      posture: "seat",
    });
  const riding: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base]);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: plants(riding, phases, pedals, "ball"),
    decisive: "pedal",
  });
}
