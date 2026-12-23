import type {
  IAutoMovieInspectionPass,
  IAutoMovieWholeBodyLandmarkState,
} from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import type { IPoseCoco18Scratch } from "../render-modes/IPoseCoco18Scratch";
import { applyPoseMode } from "../render-modes/applyPoseMode";
import { applyStructuralMode } from "../render-modes/applyStructuralMode";
import { createPoseCoco18Scratch } from "../render-modes/createPoseCoco18Scratch";
import { disposePoseCoco18Scratch } from "../render-modes/disposePoseCoco18Scratch";
import { drawPoseCoco18Pass } from "../render-modes/drawPoseCoco18Pass";

/**
 * The skeletons of the whole scene on black. A bone is not a drawn object and
 * has no path, so `parts` and `hide` do not narrow it.
 *
 * `bone-segments` draws every bone-to-child segment of any rig as a line in the
 * scene. The keypoint sets are rasterized by the drawer: `coco18` the OpenPose
 * COCO-18 joints with the 21-point hands in the DWPose annotators' colours,
 * `coco-wholebody` the same with the toe and face keypoints a figure's landmark
 * binding places on its posed skin.
 */
export const POSE_PASS: IAutoMovieRenderPass = {
  id: "pose",
  label: "Pose",
  description: "The skeletons of the scene on black.",
  parameters: [
    {
      type: "choice",
      id: "keypoints",
      label: "Keypoints",
      choices: [
        { id: "coco18", label: "COCO-18 with hands" },
        { id: "coco-wholebody", label: "COCO whole body" },
        { id: "bone-segments", label: "every bone" },
      ],
      default: "coco18",
    },
  ],
  apply: (
    scene: THREE.Scene,
    values: IAutoMovieInspectionPass.IValues,
  ): IAutoMovieRenderModeHandle =>
    applyStructuralMode(
      scene,
      (): IAutoMovieRenderModeHandle => applyPoseMode(scene, segments(values)),
    ),
  open: (): IAutoMovieRenderPass.IDrawer => {
    const scratch: IPoseCoco18Scratch = createPoseCoco18Scratch();
    return {
      draw: (props: IAutoMovieRenderPass.IDrawProps): void => {
        if (segments(props.values)) {
          props.renderer.render(props.scene, props.camera);
          return;
        }
        const landmarks: readonly AutoMovieRenderInspection.IPlacedLandmark[] =
          props.values.keypoints === "coco-wholebody"
            ? (props.landmarks ?? [])
            : [];
        const states: IAutoMovieWholeBodyLandmarkState[] = drawPoseCoco18Pass(
          scratch,
          props.renderer,
          props.scene,
          props.camera,
          props.width,
          props.height,
          landmarks,
        );
        if (landmarks.length !== 0) props.onLandmarks?.(states);
      },
      dispose: (): void => disposePoseCoco18Scratch(scratch),
    };
  },
};

/** Whether the skeletons are drawn as lines of the scene. */
function segments(values: IAutoMovieInspectionPass.IValues): boolean {
  return values.keypoints === "bone-segments";
}
