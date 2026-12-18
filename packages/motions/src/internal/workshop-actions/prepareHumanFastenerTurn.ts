import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { FASTENER_TURN } from "./FASTENER_TURN";

/** Turn a fastener once with the held wrench. */
export function prepareHumanFastenerTurn(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IFastenerTurn>,
): ReturnType<typeof FASTENER_TURN> {
  const { fastener, wrench, side, angle, clearance }: AutoMovieMotionHumanUtensilTasks.IFastenerTurn =
    context.params;
  return FASTENER_TURN(context, {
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
