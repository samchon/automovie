import type { IAutoMovieInspectionView } from "@automovie/interface";
import {
  AutoMovieRenderInspectionRequest,
  type AutoMovieRenderInspectionCamera,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderInspectionHandle,
} from "@automovie/render";

/**
 * The camera the inspector draws a placed second through: the request's view,
 * written as `text`, resolved against the subject's delivery camera and named
 * views at `seconds`, a named view with a focus framed on what the inspection
 * selects.
 *
 * The delivery camera first takes the subject raster's aspect, as a capture of
 * the subject sets it, so a view frames what a capture of the same view frames
 * whatever the canvas's shape.
 *
 * @returns The camera with its record.
 */
export function resolveInspectorCamera(
  props: IResolveInspectorCameraProps,
): AutoMovieRenderInspectionCamera.IResolveViewResult {
  const { instance, text }: typeof props = props;
  const aspect: number = instance.width / instance.height;
  if (instance.camera.aspect !== aspect) {
    instance.camera.aspect = aspect;
    instance.camera.updateProjectionMatrix();
  }
  const view: IAutoMovieInspectionView =
    AutoMovieRenderInspectionRequest.parseView(text);
  return props.resolveView({
    view,
    text,
    bounds: view.type === "named" ? props.inspection.bounds(view.focus) : null,
    camera: instance.camera,
    ...(instance.views === undefined ? {} : { views: instance.views }),
    seconds: props.seconds,
    width: instance.width,
    height: instance.height,
  });
}

interface IResolveInspectorCameraProps {
  /**
   * The resolver held by the mount for this drawing purpose.
   */
  resolveView: typeof AutoMovieRenderInspectionCamera.resolveView;

  /**
   * The created subject, placed at `seconds`.
   */
  instance: Pick<IAutoMovieRenderDrawScene, "camera" | "views" | "width" | "height">;

  /**
   * The view's text, the request's first view.
   */
  text: string;

  /**
   * The applied inspection, whose bounds frame a focused named view.
   */
  inspection: Pick<IAutoMovieRenderInspectionHandle, "bounds">;

  /**
   * The placed second.
   */
  seconds: number;
}
