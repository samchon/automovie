import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import type { AutoMovieMotionHumanUtensilTasks } from "../../tasks/AutoMovieMotionHumanUtensilTasks";
import { prepareWheelStrokePhases } from "./prepareWheelStrokePhases";

/** Apply a held-tool joint drive from the entered supports. */
export function prepareHumanFastenerTurn(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IFastenerTurn>,
): IAutoMovieMotionHumanPrepared {
  const { fastener, wrench, side, angle, clearance } = context.params;
  const phases: ReturnType<typeof prepareWheelStrokePhases> =
    prepareWheelStrokePhases(context, context.params);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [AutoMovieMotionHumanGrip.driveTool(context, {
      phases,
      target: fastener,
      tool: { prop: wrench.entity, site: wrench.site },
      side,
      angle,
      clearance,
      time: "engaged",
      holdEnd: "turned",
      end: "returned",
    })],
    decisive: "turned",
    family: "turnFastener",
  });
}
