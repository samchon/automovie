import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanUseTool,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { IHumanPlanOver } from "../../internal/action-preparation/IHumanPlanOver";
import { planHumanAction } from "../../internal/action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { motionHumanToolCycles } from "../../internal/tool-use/motionHumanToolCycles";

/* Prepare the one-handed tool cycles with their own clock and cut windows. */
export function useTool(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanUseTool.IParams>,
): IAutoMovieMotionHumanPrepared {
  const plan: IAutoMovieMotionHumanUseTool.IPlan = motionHumanToolCycles(
    context,
  );
  const motion = planHumanAction(plan, context);
  const side: AutoMovieHumanSide = plan.wields!.side;
  const over: IHumanPlanOver | undefined =
    context.carrier === undefined
      ? undefined
      : {
          name: "tool",
          channels: [`${side}Hand`, `${side}Arm`],
          start: 0,
          end: motion.end,
        };
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "work", length: motion.end, fixed: true, event: false }],
  });
  const prepared: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: { ...phases, events: () => [] },
      base: prepareHumanPlan(motion, over),
      parts: [],
      overlay: true,
      ...(motion.decisive === undefined ? {} : { decisive: motion.decisive }),
      interrupts: {
        stand: [
          {
            window: { start: "recover", end: 1 },
            kind: "inertialize",
            entry: 0,
            blend: AutoMovieMotionHumanCut.blend("deliberate"),
          },
        ],
        putDown: [
          {
            window: { start: "recover", end: 1 },
            kind: "inertialize",
            entry: 0,
            blend: AutoMovieMotionHumanCut.blend("deliberate"),
          },
        ],
      },
    });
  return { ...prepared, offers: plan.offers };
}
