import type { IAutoMovieRenderViewerSubjectView } from "../../scene/IAutoMovieRenderViewerSubjectView";
import type { IAutoMovieRenderViewerSubjectViewRequest } from "../../scene/IAutoMovieRenderViewerSubjectViewRequest";
import { applyAutoMovieViewerSubjectPose } from "./applyAutoMovieViewerSubjectPose";
import { captureSnapshot } from "./captureSnapshot";

/**
 * Apply pose, resolve populations, then synchronously draw/encode one
 * inspection image. Subject and pose are supplied labels and borrowed
 * references; equal labels do not guarantee equal scene pixels, source
 * freshness or actual hardware readiness.
 */
export function captureAutoMovieViewerSubjectView(
  request: IAutoMovieRenderViewerSubjectViewRequest,
): IAutoMovieRenderViewerSubjectView {
  applyAutoMovieViewerSubjectPose(
    request.camera,
    request.pose,
  );
  request.resolveForCamera(
    request.camera,
    request.renderer.domElement.height,
  );
  return {
    subject: request.subject,
    viewpoint: request.viewpoint ?? null,
    pose: request.pose,
    image: captureSnapshot(
      request.renderer,
      request.scene,
      request.camera,
      request.snapshot,
    ),
    deliveryEvidence: false,
  };
}
