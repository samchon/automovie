import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { DRILL } from "./DRILL";

/**
 * Drill once with the held drill.
 *
 * @see https://www.bosch-professional.com/binary/manualsmedia/o479476v21_160992A9WR_202408.pdf#page=12
 */
export function prepareHumanDrill(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IDrill>,
): ReturnType<typeof DRILL> {
  const { drill: tool, side, trigger, bit, work, ready, depth }: AutoMovieMotionHumanUtensilTasks.IDrill =
    context.params;
  return DRILL(context, {
    operands: [
      {
        type: "custodyCarry",
        props: { prop: tool, sides: [side], start: "start", end: "end" },
      },
      {
        type: "handDriveHeld",
        props: {
          prop: tool,
          side,
          by: { digit: "index", site: trigger },
          start: "start",
          time: "feed",
          holdEnd: "withdrawn",
          end: "end",
        },
      },
      {
        type: "reachArm",
        props: {
          side,
          stages: [
            {
              type: "trace",
              effector: { type: "held", prop: tool, site: bit },
              path: { type: "polyline", points: [ready, depth] },
              frame: work,
              start: "feed",
              end: "fed",
            },
            {
              type: "trace",
              effector: { type: "held", prop: tool, site: bit },
              path: { type: "polyline", points: [depth, ready] },
              frame: work,
              start: "fed",
              end: "withdrawn",
            },
          ],
        },
      },
    ],
  });
}
