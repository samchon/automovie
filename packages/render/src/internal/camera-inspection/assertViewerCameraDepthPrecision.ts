import type { AutoMovieRenderViewerCameraDepthPrecision } from "../../scene/camera/AutoMovieRenderViewerCameraDepthPrecision";
import type { IAutoMovieRenderViewerCameraDepthPrecisionReport } from "../../scene/camera/IAutoMovieRenderViewerCameraDepthPrecisionReport";
import { evaluateViewerCameraDepthPrecision } from "./evaluateViewerCameraDepthPrecision";

/**
 * Enforce the declared fixed-point depth capability gate, returning a passing
 * report or throwing with the observed status, clips, projection and bit count.
 */
export function assertViewerCameraDepthPrecision(
  props: AutoMovieRenderViewerCameraDepthPrecision.IProps,
): IAutoMovieRenderViewerCameraDepthPrecisionReport {
  const report: IAutoMovieRenderViewerCameraDepthPrecisionReport =
    evaluateViewerCameraDepthPrecision(props);
  if (report.passed === false)
    throw new Error(
      `Camera depth precision refused "${report.camera}": ${report.status}; ` +
        `clip ${String(report.sourceNear)}..${String(report.sourceFar)}m became ` +
        `${String(report.realizedNear)}..${String(report.realizedFar)}m on ` +
        `${report.projection} depth with ${String(report.observedDepthBits)} bits ` +
        `(minimum ${String(report.minimumDepthBits)}).`,
    );
  return report;
}
