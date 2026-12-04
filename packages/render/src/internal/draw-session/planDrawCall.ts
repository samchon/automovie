import type {
  IAutoMovieCaptureCell,
  IAutoMovieCaptureTime,
  IAutoMovieDrawCall,
  IAutoMovieInspectionView,
} from "@automovie/interface";
import { scaleCaptureLabels } from "../capture-layout/scaleCaptureLabels";
import { AutoMovieRenderInspectionRequest } from "../../scene/AutoMovieRenderInspectionRequest";
import type { IPlanDrawCallPlan } from "./IPlanDrawCallPlan";

/**
 * Turn one planned capture cell into the call a draw page answers: the cell's
 * second, view and inspection request, subject raster, framing span, and
 * label scale. Every planned second frames a fitted view, so it keeps one
 * camera across the capture; a view with @follow frames on the cell's own
 * second. The call's pass remains the request's shade.
 *
 * @param cell The capture cell's time, view and request.
 * @param plan The subject raster, plan times and cell layout.
 * @returns The draw call for the cell.
 */
export function planDrawCall(
  cell: Pick<IAutoMovieCaptureCell, "time" | "view" | "request">,
  plan: IPlanDrawCallPlan,
): IAutoMovieDrawCall {
  const view: IAutoMovieInspectionView = AutoMovieRenderInspectionRequest.parseView(
    cell.view,
  );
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
  };
}
