import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanUtensilTasks } from "../../tasks/AutoMovieMotionHumanUtensilTasks";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Bind a wrench or crank's three authored lengths to its working cue. */
export function prepareWheelStrokePhases(
  context: IAutoMovieMotionHumanActionContext,
  props: AutoMovieMotionHumanUtensilTasks.IWheelStroke,
): IAutoMovieMotionHumanPhases<"start" | "approach" | "engaged" | "turned" | "returned" | "end"> {
  const { above } = HumanMotionBound;
  return AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: above("approachSeconds", props.approachSeconds, 0, "s"), fixed: true, event: false },
      { name: "engaged", length: above("strokeSeconds", props.strokeSeconds, 0, "s"), fixed: true },
      { name: "turned", length: above("returnSeconds", props.returnSeconds, 0, "s"), fixed: true },
      { name: "returned", length: 0, fixed: true },
    ],
  });
}
