import type {
  IAutoMovieInspectionDroppedLabel,
  IAutoMovieInspectionLabel,
  IAutoMovieInspectionLabelPlacement,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderPicture } from "../../picture/AutoMovieRenderPicture";
import { readCameraLens } from "../camera-inspection/readCameraLens";
import { readRasterLabelBox } from "../raster-processing/readRasterLabelBox";
import type { IPlaceInspectionLabelsProps } from "./IPlaceInspectionLabelsProps";

/**
 * Admit projected labels in input order against the box each stamp paints.
 * Report labels behind the camera, outside the picture or overlapping an
 * earlier paint box as dropped. Width, height and scale are positive safe
 * integers. Returned coordinates identify the projected pixel anchors.
 */
export function placeInspectionLabels(
  props: IPlaceInspectionLabelsProps,
): IAutoMovieInspectionLabelPlacement {
  for (const [name, value] of [
    ["width", props.width],
    ["height", props.height],
    ["scale", props.scale],
  ] as const)
    if (value <= 0)
      throw new Error(`Label ${name} ${value} is not a positive integer`);

  const labels: IAutoMovieInspectionLabel[] = [];
  const dropped: IAutoMovieInspectionDroppedLabel[] = [];
  const boxes: [number, number, number, number][] = [];
  const point: THREE.Vector3 = new THREE.Vector3();
  const eye: THREE.Vector3 = new THREE.Vector3();
  for (const box of props.boxes) {
    point.set(
      (box.min.x + box.max.x) / 2,
      (box.min.y + box.max.y) / 2,
      (box.min.z + box.max.z) / 2,
    );
    // A perspective division maps points behind the eye past the far plane,
    // so the view-space depth tells them apart before projecting.
    eye.copy(point).applyMatrix4(props.camera.matrixWorldInverse);
    point.project(props.camera);
    const x: number = ((point.x + 1) / 2) * props.width;
    const y: number = ((1 - point.y) / 2) * props.height;
    // The in-range tests are written positively so an anchor without a
    // number fails them and is dropped rather than painted.
    const reason: IAutoMovieInspectionDroppedLabel.Reason | null =
      readCameraLens(props.camera).type === "perspective" && eye.z >= 0
        ? "behind-camera"
        : point.z < -1 || point.z > 1
          ? "depth-clipped"
          : x < 0 || x >= props.width || y < 0 || y >= props.height
            ? "offscreen"
            : null;
    const label: IAutoMovieInspectionLabel = {
      path: box.path,
      text: box.path.split("/").at(-1) || "(root)",
      x:
        reason === null
          ? Math.min(props.width - 1, Math.round(x))
          : Math.round(x),
      y:
        reason === null
          ? Math.min(props.height - 1, Math.round(y))
          : Math.round(y),
    };
    if (reason !== null) {
      dropped.push({ ...label, reason });
      continue;
    }
    const paint: AutoMovieRenderPicture.ILabelBox = readRasterLabelBox(
      props,
      label.text,
      props.scale,
      label,
      props.font,
    );
    const area: [number, number, number, number] = [
      paint.left,
      paint.top,
      paint.left + paint.width,
      paint.top + paint.height,
    ];
    if (
      boxes.some(
        (kept: [number, number, number, number]): boolean =>
          area[0] < kept[2] &&
          kept[0] < area[2] &&
          area[1] < kept[3] &&
          kept[1] < area[3],
      )
    ) {
      dropped.push({ ...label, reason: "overlap" });
      continue;
    }
    boxes.push(area);
    labels.push(label);
  }
  return { labels, dropped };
}
