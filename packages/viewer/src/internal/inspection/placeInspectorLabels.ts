import type { IAutoMovieInspectionLabel } from "@automovie/interface";
import {
  AutoMovieRenderPicture,
  type IAutoMovieRenderInspectionHandle,
} from "@automovie/render";
import type * as THREE from "three";

import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import type { IAutoMovieViewerInspectorSceneHost } from "../../inspector/IAutoMovieViewerInspectorSceneHost";

/**
 * Place a paused picture's labels and convert them to CSS pixels from its corner.
 *
 * The inspection places labels on the subject's raster, and the renderer gives
 * the box each is stamped in. Both scale by the ratio of the canvas's size to
 * that raster, and the stamp's font pixel stays at least one CSS pixel, as a
 * capture keeps it at least one sheet pixel.
 *
 * @param props The applied inspection, the camera drawn through, the subject's
 *   raster and the canvas size shown.
 * @returns The kept labels with their boxes, and the ones dropped.
 */
export function placeInspectorLabels(
  props: IPlaceInspectorLabelsProps,
): IAutoMovieViewerInspectorScene.ILabels {
  const { width, height } = props.raster;
  const { shown } = props;
  if (shown.width <= 0 || shown.height <= 0)
    return { labels: [], dropped: 0, droppedLabels: [] };
  const scale: number = Math.max(1, Math.ceil(height / shown.height));
  const across: number = shown.width / width;
  const down: number = shown.height / height;
  const placed: ReturnType<IAutoMovieRenderInspectionHandle["labels"]> =
    props.inspection.labels(props.camera, width, height, scale);
  return {
    labels: placed.labels.map(
      (
        label: IAutoMovieInspectionLabel,
      ): IAutoMovieViewerInspectorScene.ILabels["labels"][number] => {
        const box: AutoMovieRenderPicture.ILabelBox =
          AutoMovieRenderPicture.labelBox(
            props.raster,
            label.text,
            scale,
            label,
          );
        return {
          path: label.path,
          text: label.text,
          left: box.left * across,
          top: box.top * down,
          width: box.width * across,
          height: box.height * down,
          glyphs: {
            left: box.glyphs.left * across,
            top: box.glyphs.top * down,
            width: box.glyphs.width * across,
            height: box.glyphs.height * down,
          },
        };
      },
    ),
    dropped: placed.dropped.length,
    droppedLabels: placed.dropped,
  };
}

interface IPlaceInspectorLabelsPropsRaster {
  width: number;
  height: number;
}

interface IPlaceInspectorLabelsProps {
  /**
   * The inspection applied to the picture.
   */
  inspection: Pick<IAutoMovieRenderInspectionHandle, "labels">;

  /**
   * The camera the picture was drawn through.
   */
  camera: THREE.Camera;

  /**
   * The subject's raster in pixels.
   */
  raster: IPlaceInspectorLabelsPropsRaster;

  /**
   * The picture as laid out on the canvas.
   */
  shown: Pick<IAutoMovieViewerInspectorSceneHost.ISize, "width" | "height">;
}
