import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanTravelCar,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { planHumanAction } from "../action-preparation/planHumanAction";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { humanTravelCarGetIn } from "./humanTravelCarGetIn";

/**
 * Plan the leg-first car entry once and lay its support events on the
 * action's clock.
 */
export function prepareBaseCarEntry(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanTravelCar.IParams,
): IAutoMovieMotionHumanBase.IPreparedCarEntry {
  const motion: IHumanPlan = planHumanAction(
    humanTravelCarGetIn.plan({ ...context, params: props }),
    context,
  );
  const at = (name: string): number =>
    motion.events.find(
      (event: IAutoMovieMotionEvent): boolean => event.name === name,
    )!.time;
  return {
    phases: AutoMovieMotionHumanPhases.sequence<
      "stand" | "pivot" | "leadIn" | "seated",
      "swung"
    >(context, {
      phases: [
        {
          name: "stand",
          length: { type: "at", time: at("pivot") },
          event: false,
        },
        { name: "pivot", length: { type: "at", time: at("leadIn") } },
        { name: "leadIn", length: { type: "at", time: at("seated") } },
        { name: "seated", length: { type: "at", time: motion.end } },
      ],
      names: { end: "swung" },
    }),
    base: prepareHumanPlan(motion),
  };
}
