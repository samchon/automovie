import type {
  IAutoMovieErrorRange,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanUtensilTasks } from "../../tasks/AutoMovieMotionHumanUtensilTasks";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";

/** Bind a wrench or crank's three authored lengths to its working cue. */
export function prepareWheelStrokePhases(
  context: IAutoMovieMotionHumanActionContext,
  props: AutoMovieMotionHumanUtensilTasks.IWheelStroke,
): IAutoMovieResult<IAutoMovieMotionHumanPhases<"start" | "approach" | "engaged" | "turned" | "returned" | "end">, IAutoMovieMotionError, null> {
  const range: IAutoMovieErrorRange = {
    kind: "range", minimum: 0, maximum: null, unit: "s", open: "minimum",
  };
  const approach: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange("approachSeconds", props.approachSeconds, range);
  if (!approach.success) return approach;
  const stroke: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange("strokeSeconds", props.strokeSeconds, range);
  if (!stroke.success) return stroke;
  const returning: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange("returnSeconds", props.returnSeconds, range);
  if (!returning.success) return returning;
  const value: IAutoMovieMotionHumanPhases<"start" | "approach" | "engaged" | "turned" | "returned" | "end"> = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: approach.value, fixed: true, event: false },
      { name: "engaged", length: stroke.value, fixed: true },
      { name: "turned", length: returning.value, fixed: true },
      { name: "returned", length: 0, fixed: true },
    ],
  });
  return { success: true, value };
}
