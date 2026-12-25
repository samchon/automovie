import type {
  IAutoMovieCaptureCell,
  IAutoMovieCaptureDrawing,
  IAutoMovieCapturePlan,
  IAutoMovieDrawCall,
} from "@automovie/interface";

import { formatInspectionCameraView } from "../camera-inspection/formatInspectionCameraView";
import { stampDrawLegend } from "../raster-processing/stampDrawLegend";
import type { IDrawSession } from "./IDrawSession";
import type { IInstanceInspection } from "./IInstanceInspection";
import { drawSessionCall } from "./drawSessionCall";
import { planDrawCall } from "./planDrawCall";

/**
 * The capture run's draw function: draw one planned cell through
 * {@link planDrawCall}, returning its picture with the legend of its marks in
 * the top-left corner by `stampDrawLegend`, the legend texts and the
 * inspection's labels for the run to stamp, the session's backend, the
 * resolved camera as JSON with the fixed view text that draws it again, and
 * the paths each pattern resolved to. Source-backed trail segments keep the
 * settled draw's exact played clocks and positions for capture.
 */
export async function drawSessionCell(
  session: IDrawSession,
  cell: IAutoMovieCaptureCell,
  plan: Pick<IAutoMovieCapturePlan, "subject" | "times" | "layout">,
): Promise<IAutoMovieCaptureDrawing> {
  const call: IAutoMovieDrawCall = planDrawCall(cell, plan);
  const { picture, result } = await drawSessionCall(
    session,
    call,
    `Cell ${cell.name}`,
  );
  const { instanceInspection }: typeof result & IInstanceInspection = result;
  return {
    picture,
    ...(instanceInspection === undefined ? {} : { instanceInspection }),
    labels: [
      ...stampDrawLegend(picture, result.legend, call.scale, plan.subject.labelFont),
      ...result.labels,
    ],
    backend: session.backend,
    camera: JSON.stringify(result.camera),
    repeat: formatInspectionCameraView(result.camera),
    resolved: result.resolved,
    ...(result.diagnostics === undefined
      ? {}
      : { diagnostics: result.diagnostics }),
    ...(result.motionTrails === undefined
      ? {}
      : { motionTrails: result.motionTrails }),
    ...(result.droppedLabels === undefined
      ? {}
      : { droppedLabels: result.droppedLabels }),
    ...(result.undrawn === undefined ? {} : { undrawn: result.undrawn }),
    ...(result.picks === undefined ? {} : { picks: result.picks }),
  };
}
