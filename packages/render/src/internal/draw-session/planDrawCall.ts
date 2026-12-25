import type {
  IAutoMovieCaptureCell,
  IAutoMovieCaptureTime,
  IAutoMovieDrawCall,
  IAutoMovieInspectionView,
} from "@automovie/interface";

import { scaleCaptureLabels } from "../capture-layout/scaleCaptureLabels";
import { parseInspectionView } from "../inspection-identity/parseInspectionView";
import type { IPlanDrawCallPlan } from "./IPlanDrawCallPlan";

/**
 * Build a draw call from a capture cell and its plan.
 *
 * Fit over every planned time unless the view follows the cell's own second.
 */
export function planDrawCall(
  cell: Pick<IAutoMovieCaptureCell, "time" | "view" | "request">,
  plan: IPlanDrawCallPlan,
): IAutoMovieDrawCall {
  const view: IAutoMovieInspectionView = parseInspectionView(cell.view);
  return {
    seconds: cell.time.seconds,
    view: cell.view,
    request: cell.request,
    width: plan.subject.width,
    height: plan.subject.height,
    frame:
      view.type === "named" && view.follow
        ? [cell.time.seconds]
        : plan.times.map(
            (time: Pick<IAutoMovieCaptureTime, "seconds">): number =>
              time.seconds,
          ),
    scale: scaleCaptureLabels(plan.subject, plan.layout),
    // Only labels are placed by the page, so only they need the letters there.
    ...(plan.subject.labelFont === undefined || cell.request.label.length === 0
      ? {}
      : { labelFont: plan.subject.labelFont }),
  };
}
