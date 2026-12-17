import type {
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { FASTENER_TURN } from "./FASTENER_TURN";
import { prepareWheelStrokePhases } from "./prepareWheelStrokePhases";

/** Apply a held-tool joint drive from the entered supports. */
export function prepareHumanFastenerTurn(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IFastenerTurn>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { fastener, wrench, side, angle, clearance } = context.params;
  const clock: ReturnType<typeof prepareWheelStrokePhases> =
    prepareWheelStrokePhases(context, context.params);
  if (!clock.success) return clock;
  const phases: typeof clock.value = clock.value;
  return FASTENER_TURN(context, {
    clocks: [phases],
    operands: [
      {
        type: "gripDriveTool",
        props: {
          target: fastener,
          tool: { prop: wrench.entity, site: wrench.site },
          side,
          angle,
          clearance,
          time: "engaged",
          holdEnd: "turned",
          end: "returned",
        },
      },
    ],
  });
}
