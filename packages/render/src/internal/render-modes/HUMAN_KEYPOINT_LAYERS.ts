import type { IAutoMovieLandmarkSet } from "@automovie/interface";

import { POSE_COCO18_COLORS } from "./POSE_COCO18_COLORS";
import { POSE_COCO18_HAND_EDGES } from "./POSE_COCO18_HAND_EDGES";
import { POSE_COCO18_HAND_WIDTH } from "./POSE_COCO18_HAND_WIDTH";
import { POSE_COCO18_KEYPOINT_RADIUS } from "./POSE_COCO18_KEYPOINT_RADIUS";
import { POSE_COCO18_LIMBS } from "./POSE_COCO18_LIMBS";
import { POSE_COCO18_STICK_WIDTH } from "./POSE_COCO18_STICK_WIDTH";
import { POSE_WHOLEBODY_FACE_RADIUS } from "./POSE_WHOLEBODY_FACE_RADIUS";
import { POSE_WHOLEBODY_TOES } from "./POSE_WHOLEBODY_TOES";

type Shape = IAutoMovieLandmarkSet.IShape;

/** Hand keypoints are red circles in DWPose, and face keypoints white ones. */
const RED: IAutoMovieLandmarkSet.IColor = [1, 0, 0];
const WHITE: IAutoMovieLandmarkSet.IColor = [1, 1, 1];

/** First and last index of the inner face in COCO-WholeBody. */
const FACE: readonly [number, number] = [40, 90];

/**
 * The shapes of the two human keypoint sets, as DWPose draws them: every limb a
 * filled ellipse in its palette colour, then the keypoints that cap the limbs,
 * then the hands and at last the face. A figure without toe or face points
 * draws exactly BODY_18 with hands.
 *
 * The points are `body.<joint>`, `toe.<foot>`, `leftHand.<keypoint>`,
 * `rightHand.<keypoint>` and `face.<index>`. The ankle-to-toe limbs follow the
 * body's, as Wan2.2-Animate appends them.
 *
 * @todo Waits for a compiled rig to carry its landmark sets. Then the human
 *   package holds both sets with the places of their points, and this table,
 *   its colours and what places the points leave the renderer.
 */
export const HUMAN_KEYPOINT_LAYERS: IAutoMovieLandmarkSet["layers"] = [
  [
    ...POSE_COCO18_LIMBS.map(
      ([from, to]: readonly [number, number], limb: number): Shape => ({
        type: "ellipse",
        from: `body.${from}`,
        to: `body.${to}`,
        width: POSE_COCO18_STICK_WIDTH * 2,
        color: POSE_COCO18_COLORS[limb]!,
      }),
    ),
    ...POSE_WHOLEBODY_TOES.map(
      ({ ankle, limb }: Toe, foot: number): Shape => ({
        type: "ellipse",
        from: `body.${ankle}`,
        to: `toe.${foot}`,
        width: POSE_COCO18_STICK_WIDTH * 2,
        color: limb,
      }),
    ),
  ],
  [
    ...POSE_COCO18_COLORS.map(
      (color: IAutoMovieLandmarkSet.IColor, joint: number): Shape => ({
        type: "disc",
        at: `body.${joint}`,
        radius: POSE_COCO18_KEYPOINT_RADIUS,
        color,
      }),
    ),
    ...POSE_WHOLEBODY_TOES.map(
      ({ keypoint }: Toe, foot: number): Shape => ({
        type: "disc",
        at: `toe.${foot}`,
        radius: POSE_COCO18_KEYPOINT_RADIUS,
        color: keypoint,
      }),
    ),
  ],
  [...drawHand("leftHand"), ...drawHand("rightHand")],
  Array.from(
    { length: FACE[1] - FACE[0] + 1 },
    (_: unknown, order: number): Shape => ({
      type: "disc",
      at: `face.${FACE[0] + order}`,
      radius: POSE_WHOLEBODY_FACE_RADIUS,
      color: WHITE,
    }),
  ),
];

type Toe = (typeof POSE_WHOLEBODY_TOES)[number];

/** A hand's edges and then its 21 keypoints. */
function drawHand(hand: string): Shape[] {
  return [
    ...POSE_COCO18_HAND_EDGES.map(
      ([from, to]: readonly [number, number], edge: number): Shape => ({
        type: "line",
        from: `${hand}.${from}`,
        to: `${hand}.${to}`,
        width: POSE_COCO18_HAND_WIDTH,
        color: colorHandEdge(edge),
      }),
    ),
    ...Array.from(
      { length: POSE_COCO18_HAND_EDGES.length + 1 },
      (_: unknown, keypoint: number): Shape => ({
        type: "disc",
        at: `${hand}.${keypoint}`,
        radius: POSE_COCO18_KEYPOINT_RADIUS,
        color: RED,
      }),
    ),
  ];
}

/** matplotlib `hsv_to_rgb([i / 20, 1, 1])`: the hue wheel over edge index. */
function colorHandEdge(edge: number): IAutoMovieLandmarkSet.IColor {
  const h: number = (edge / POSE_COCO18_HAND_EDGES.length) * 6;
  const i: number = Math.floor(h);
  const f: number = h - i;
  switch (i % 6) {
    case 0:
      return [1, f, 0];
    case 1:
      return [1 - f, 1, 0];
    case 2:
      return [0, 1, f];
    case 3:
      return [0, 1 - f, 1];
    case 4:
      return [f, 0, 1];
    default:
      return [1, 0, 1 - f];
  }
}
