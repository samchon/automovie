import type {
  IAutoMovieDrawResult,
  IAutoMovieInspectionPass,
  IAutoMovieLandmarkSet,
} from "@automovie/interface";
import type * as THREE from "three";

import type { IAutoMovieRenderLandmarkSupply } from "../../scene/viewer/IAutoMovieRenderLandmarkSupply";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import type { ILandmarkBody } from "../render-modes/ILandmarkBody";
import type { ILandmarkFigure } from "../render-modes/ILandmarkFigure";
import type { ILandmarkScratch } from "../render-modes/ILandmarkScratch";
import { admitLandmarkSet } from "../render-modes/admitLandmarkSet";
import { applyPoseMode } from "../render-modes/applyPoseMode";
import { applyStructuralMode } from "../render-modes/applyStructuralMode";
import { createLandmarkScratch } from "../render-modes/createLandmarkScratch";
import { disposeLandmarkScratch } from "../render-modes/disposeLandmarkScratch";
import { drawLandmarks } from "../render-modes/drawLandmarks";
import { listLandmarkBodies } from "../render-modes/listLandmarkBodies";
import { listUndrawnBodies } from "../render-modes/listUndrawnBodies";
import { placeLandmarks } from "../render-modes/placeLandmarks";
import { readShownScene } from "../render-modes/readShownScene";

/**
 * The pose pass: the skeletons of the scene on black.
 *
 * `bone-segments` draws every bone-to-child segment of any rig as a line in the
 * scene. Any other value names a landmark set. It is drawn for each body whose rig
 * states a set of that name, whatever the body is, and for the bodies that a supply
 * gives one. A body without it is left out and named beside the picture.
 *
 * @throws When a supplied set cannot be drawn as it says or takes the name of the
 *   segments.
 */
export function createPosePass(
  supplies: readonly IAutoMovieRenderLandmarkSupply[] = [],
): IAutoMovieRenderPass {
  for (const { set } of supplies) {
    if (set.id === SEGMENTS)
      throw new Error(`No landmark set of the pose pass can be named "${SEGMENTS}"`);
    admitLandmarkSet(set);
  }
  return {
    id: "pose",
    label: "Pose",
    description: "The skeletons of the scene on black.",
    ...(supplies.length === 0 ? {} : { widens: true }),
    parameters: [
      {
        type: "choice",
        id: "keypoints",
        label: "Keypoints",
        choices: [
          ...new Map(
            [
              ...OWN,
              ...supplies.map(({ set: { id, label } }) => ({ id, label })),
            ].map((option) => [option.id, option] as const),
          ).values(),
        ],
        default: OWN[0]!.id,
        extensible: true,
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
      const scratch: ILandmarkScratch = createLandmarkScratch();
      return {
        draw: (props: IAutoMovieRenderPass.IDrawProps): void => {
          if (segments(props.values))
            props.renderer.render(props.scene, props.camera);
          else
            drawLandmarks(scratch, props, (): ILandmarkFigure[] =>
              placeLandmarks(props, String(props.values.keypoints), supplies),
            );
        },
        dispose: (): void => disposeLandmarkScratch(scratch),
      };
    },
    report: (
      scene: THREE.Scene,
      values: IAutoMovieInspectionPass.IValues,
    ): Pick<IAutoMovieDrawResult, "landmarkSet" | "undrawn"> => {
      if (segments(values)) return {};
      const id: string = String(values.keypoints);
      return readShownScene(
        scene,
        (): Pick<IAutoMovieDrawResult, "landmarkSet" | "undrawn"> => {
          const bodies: ILandmarkBody[] = listLandmarkBodies(scene, id, supplies);
          const undrawn: string[] = listUndrawnBodies(scene, bodies);
          const landmarkSet: IAutoMovieLandmarkSet | undefined =
            bodies[0]?.set ?? supplies.find(({ set }): boolean => set.id === id)?.set;
          return {
            ...(landmarkSet === undefined ? {} : { landmarkSet }),
            ...(undrawn.length === 0 ? {} : { undrawn }),
          };
        },
      );
    },
  };
}

/** The value that draws the bones as lines of the scene. */
const SEGMENTS: string = "bone-segments";

/** The names that every subject offers: two formats of video models, and the segments. */
const OWN: readonly IAutoMovieInspectionPass.IOption[] = [
  { id: "coco18", label: "COCO-18 with hands" },
  { id: "coco-wholebody", label: "COCO whole body" },
  { id: SEGMENTS, label: "every bone" },
];

/** Whether the skeletons are drawn as lines of the scene. */
function segments(values: IAutoMovieInspectionPass.IValues): boolean {
  return values.keypoints === SEGMENTS;
}
