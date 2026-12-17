import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
} from "@automovie/interface";

import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { WHEEL_RESEAT } from "./WHEEL_RESEAT";

/** Draw the wheel off its hub with both hands and seat it again. */
export function prepareHumanWheelReseat(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IWheelReseat>,
): ReturnType<typeof WHEEL_RESEAT> {
  const { hub, wheel, lead, support, clearance }: AutoMovieMotionHumanUtensilTasks.IWheelReseat =
    context.params;
  const seated: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "held", prop: wheel.entity, site: wheel.site },
    target: hub,
    align: "frame",
    freedom: { type: "fixed" },
  };
  return WHEEL_RESEAT(context, {
    operands: [
      {
        type: "custodyPlace",
        props: {
          prop: wheel.entity,
          side: lead,
          target: { type: "mount", entity: hub.entity, site: hub.site },
          via: wheel.site,
          freedom: { type: "fixed" },
          setback: clearance,
          stages: [
            { type: "goal", goal: seated, start: "supported" },
            {
              type: "goal",
              goal: {
                ...seated,
                target: { type: "proportional", of: hub, y: { metres: clearance } },
              },
              start: "removed",
              end: "returning",
            },
          ],
          start: "start",
          time: "mounted",
          end: "handsClear",
          support: {
            side: lead === "left" ? "right" : "left",
            site: support,
            freedom: { type: "fixed" },
            start: "supported",
            end: "mounted",
          },
        },
      },
    ],
  });
}
