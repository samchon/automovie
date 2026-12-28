import type {
  IAutoMovieConstraintError,
  IAutoMovieInspectionFocus,
  IAutoMovieInspectionView,
} from "@automovie/interface";
import {
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionRequest,
  type AutoMovieRenderInspectionCamera,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderInspectionHandle,
  type IAutoMovieRenderViewerSubjectBounds,
} from "@automovie/render";

import { refuseCamera } from "../display/refuseCamera";

/**
 * The camera the inspector draws a placed second through: one of the request's views,
 * written as `text`, resolved against the subject's delivery camera and named
 * views at `seconds`, a named view with a focus framed on what the inspection
 * selects. A focus that frames nothing is told to `unframed`, and the view frames all
 * that is drawn.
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
    props.parsedView ?? AutoMovieRenderInspectionRequest.parseView(text);
  function frame(
    focus: IAutoMovieInspectionFocus | null,
  ): IAutoMovieRenderViewerSubjectBounds | null {
    const box: IAutoMovieRenderViewerSubjectBounds | null =
      props.inspection.bounds(focus);
    if (box !== null || focus === null) return box;
    props.unframed?.(AutoMovieRenderInspection.describeMissedFocus(text));
    return props.inspection.bounds();
  }
  const resolved: AutoMovieRenderInspectionCamera.IResolveViewResult =
    props.resolveView({
      view,
      text,
      bounds:
        view.type === "named" &&
        view.name !== "film" &&
        (instance.views === undefined ||
          !Object.hasOwn(instance.views, view.name))
          ? frame(view.focus)
          : null,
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
   * Pre-parsed view for `text`, avoiding reparsing each frame when held by the caller.
   */
  parsedView?: IAutoMovieInspectionView;

  /**
   * The applied inspection, whose bounds frame a focused named view.
   */
  inspection: Pick<IAutoMovieRenderInspectionHandle, "bounds">;

  /**
   * The placed second.
   */
  seconds: number;

  /**
   * Told when the focus of the view frames nothing.
   */
  unframed?: (finding: IAutoMovieConstraintError) => void;
}
