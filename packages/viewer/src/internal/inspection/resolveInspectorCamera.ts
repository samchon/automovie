import type { IAutoMovieInspectionView } from "@automovie/interface";
import {
  AutoMovieRenderInspectionRequest,
  type AutoMovieRenderInspectionCamera,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderInspectionHandle,
} from "@automovie/render";

import { refuseCamera } from "../display/refuseCamera";

/**
 * The camera the inspector draws a placed second through: one of the request's views,
 * written as `text`, resolved against the subject's delivery camera and named
 * views at `seconds`, a named view with a focus framed on what the inspection
 * selects.
 *
 * A copy of the delivery camera takes the subject raster's aspect, as a capture
 * of the subject sets it, so a view frames what a capture of the same view
 * frames whatever the canvas's shape. The subject's own camera keeps its
 * numbers.
 *
 * @returns The camera with its record.
 * @throws When the view's camera can draw no picture.
 */
export function resolveInspectorCamera(
  props: IResolveInspectorCameraProps,
): AutoMovieRenderInspectionCamera.IResolveViewResult {
  const { instance, text }: typeof props = props;
  const view: IAutoMovieInspectionView =
    AutoMovieRenderInspectionRequest.parseView(text);
  const resolved: AutoMovieRenderInspectionCamera.IResolveViewResult =
    props.resolveView({
      view,
      text,
      bounds:
        view.type === "named" ? props.inspection.bounds(view.focus) : null,
      camera: props.copyCamera(
        instance.camera,
        instance.width / instance.height,
      ),
      ...(instance.views === undefined ? {} : { views: instance.views }),
      seconds: props.seconds,
      width: instance.width,
      height: instance.height,
    });
  const refusal: string | null = refuseCamera(resolved.camera);
  if (refusal !== null) throw new Error(refusal);
  return resolved;
}

interface IResolveInspectorCameraProps {
  /**
   * The resolver held by the mount for this drawing purpose.
   */
  resolveView: typeof AutoMovieRenderInspectionCamera.resolveView;

  /**
   * The stand-in for the delivery camera held for the same purpose.
   */
  copyCamera: ReturnType<typeof AutoMovieRenderInspectionCamera.createCopy>;

  /**
   * The created subject, placed at `seconds`.
   */
  instance: Pick<IAutoMovieRenderDrawScene, "camera" | "views" | "width" | "height">;

  /**
   * The view's text.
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
