import type {
  IAutoMovieInspectionDroppedLabel,
  IAutoMovieInspectionLabel,
  IAutoMovieInspectionLabelPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderPicture } from "../../../picture/AutoMovieRenderPicture";
import { rasterLabelBox } from "../../../picture/internal/rasterLabelBox";
import { AutoMovieRenderThreeKind } from "../../AutoMovieRenderThreeKind";

/*
 * Place labels on a picture: project each labelled path's centre through the
 * camera into pixels and keep a label only where its box overlaps no label kept
 * before it.
 *
 * Each path is given as its world box, and its label reads the path's last
 * name, `(root)` for the empty path. A label's anchor is the pixel the centre
 * of its box projects to, with the top-left of the picture at (0, 0), x to the
 * right and y down, and its box is the box `AutoMovieRenderPicture.stampRasterLabel` stamps
 * at `scale` with its top-left corner on the anchor: `scale * (4 * length + 3)`
 * pixels wide and `9 * scale` high. Labels are taken in the order given; one
 * whose clamped paint box overlaps a kept box, or whose anchor lies behind the
 * camera, outside the depth range or outside the picture, is listed in
 * `dropped` with its projected anchor and that reason instead, so a reader
 * knows it was asked for and why it is missing.
 *
 * The camera's world matrix and projection must be current.
 *
 * It throws for a size or scale that is not positive.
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
      AutoMovieRenderThreeKind.isPerspectiveCamera(props.camera) && eye.z >= 0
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
    const paint: AutoMovieRenderPicture.ILabelBox = rasterLabelBox(
      props,
      label.text,
      props.scale,
      label,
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

interface IPlaceInspectionLabelsPropsBox {
  path: string;
  min: IAutoMovieVector3;
  max: IAutoMovieVector3;
}

interface IPlaceInspectionLabelsProps {
  /*
   * What to label: each path with its world box in metres.
   */
  boxes: readonly IPlaceInspectionLabelsPropsBox[];

  /*
   * The camera the picture is drawn through.
   */
  camera: THREE.Camera;

  /*
   * Picture width in pixels.
   */
  width: number;

  /*
   * Picture height in pixels.
   */
  height: number;

  /*
   * Size of one font pixel of the stamp, in picture pixels.
   */
  scale: number;
}
