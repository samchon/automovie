import type { IAutoMovieWholeBodyLandmarkState } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import { HUMAN_KEYPOINT_LAYERS } from "./HUMAN_KEYPOINT_LAYERS";
import type { ILandmarkFigure } from "./ILandmarkFigure";
import type { ILandmarkFrame } from "./ILandmarkFrame";
import type { ILandmarkScratch } from "./ILandmarkScratch";
import type { IPoseFigure } from "./IPoseFigure";
import type { IPoseLandmarks } from "./IPoseLandmarks";
import { collectPoseCoco18Skeletons } from "./collectPoseCoco18Skeletons";
import { derivePoseCoco18Pose } from "./derivePoseCoco18Pose";
import { drawLandmarks } from "./drawLandmarks";
import { placeHumanKeypoints } from "./placeHumanKeypoints";
import { placePoseLandmarks } from "./placePoseLandmarks";
import { prepareLandmarkProjection } from "./prepareLandmarkProjection";
import { reportPoseLandmarks } from "./reportPoseLandmarks";

/**
 * Draw the scene's people as the pose pass's two human keypoint sets show them.
 *
 * `landmarks`, placed only for `coco-wholebody`, add each bound figure's toe
 * keypoints with their ankle limbs and its visible face points. Without them
 * the overlay is exactly `coco18`'s. Returns what was drawn of each landmark, in
 * their order; none without them.
 *
 * Joints are projected with the drawing camera; a joint behind it is dropped
 * with the segments touching it, as a detector's missed keypoint drops them.
 */
export function drawPoseCoco18Pass(
  scratch: ILandmarkScratch,
  renderer: ILandmarkFrame["renderer"],
  scene: THREE.Scene,
  camera: THREE.Camera,
  width: number,
  height: number,
  landmarks: readonly AutoMovieRenderInspection.IPlacedLandmark[] = [],
): IAutoMovieWholeBodyLandmarkState[] {
  const frame: ILandmarkFrame = { renderer, scene, camera, width, height };
  let states: IAutoMovieWholeBodyLandmarkState[] = [];
  drawLandmarks(
    scratch,
    frame,
    { layers: HUMAN_KEYPOINT_LAYERS },
    (): ILandmarkFigure[] => {
      const figures: IPoseFigure[] = collectPoseCoco18Skeletons(
        scene,
        landmarks.length !== 0,
      );
      const placed: (IPoseLandmarks | null)[] = figures.map(
        (figure: IPoseFigure): IPoseLandmarks | null =>
          placePoseLandmarks(figure, landmarks),
      );
      if (landmarks.length !== 0)
        states = reportPoseLandmarks(landmarks, figures, placed);
      const project: ReturnType<typeof prepareLandmarkProjection> =
        prepareLandmarkProjection(frame);
      return figures.flatMap(
        (figure: IPoseFigure, index: number): ILandmarkFigure[] =>
          placeHumanKeypoints(
            project,
            derivePoseCoco18Pose(figure),
            placed[index]!,
          ),
      );
    },
  );
  return states;
}
