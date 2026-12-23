import type {
  IAutoMovieDrawResult,
  IAutoMovieInspectionPass,
  IAutoMovieWholeBodyLandmarkState,
} from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IAutoMovieRenderLandmarkSupply } from "../../scene/viewer/IAutoMovieRenderLandmarkSupply";
import type { IAutoMovieRenderModeHandle } from "../../scene/viewer/IAutoMovieRenderModeHandle";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import type { ILandmarkFigure } from "../render-modes/ILandmarkFigure";
import type { ILandmarkScratch } from "../render-modes/ILandmarkScratch";
import { admitLandmarkSet } from "../render-modes/admitLandmarkSet";
import { applyPoseMode } from "../render-modes/applyPoseMode";
import { applyStructuralMode } from "../render-modes/applyStructuralMode";
import { createLandmarkScratch } from "../render-modes/createLandmarkScratch";
import { disposeLandmarkScratch } from "../render-modes/disposeLandmarkScratch";
import { drawLandmarks } from "../render-modes/drawLandmarks";
import { drawPoseCoco18Pass } from "../render-modes/drawPoseCoco18Pass";
import { hasPersonBones } from "../render-modes/hasPersonBones";
import { listUndrawnBodies } from "../render-modes/listUndrawnBodies";
import { placeLandmarks } from "../render-modes/placeLandmarks";

/**
 * The pose pass with the landmark sets of a subject's own bodies beside what it
 * draws for every subject.
 *
 * `bone-segments` draws every bone-to-child segment of any rig as a line in the
 * scene. The keypoint sets are rasterized by the drawer: `coco18` the OpenPose
 * COCO-18 joints with the 21-point hands in the DWPose annotators' colours,
 * `coco-wholebody` the same with the toe and face keypoints a figure's landmark
 * binding places on its posed skin, and each supplied set as it is written.
 *
 * @throws When a set cannot be drawn as it says or has the id of another.
 */
export function createPosePass(
  supplies: readonly IAutoMovieRenderLandmarkSupply[] = [],
): IAutoMovieRenderPass {
  const sets: Map<string, IAutoMovieRenderLandmarkSupply> = new Map();
  for (const supply of supplies) {
    const { id } = supply.set;
    if (
      sets.has(id) ||
      OWN.some((own: IAutoMovieInspectionPass.IOption): boolean => own.id === id)
    )
      throw new Error(`Two landmark sets of the pose pass are named "${id}"`);
    admitLandmarkSet(supply.set);
    sets.set(id, supply);
  }
  function find(
    values: IAutoMovieInspectionPass.IValues,
  ): IAutoMovieRenderLandmarkSupply | undefined {
    return sets.get(String(values.keypoints));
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
          ...OWN,
          ...supplies.map(
            ({ set }): IAutoMovieInspectionPass.IOption => ({
              id: set.id,
              label: set.label,
            }),
          ),
        ],
        default: OWN[0]!.id,
        extensible: true,
      },
    ],
    binds: (values: IAutoMovieInspectionPass.IValues): boolean =>
      values.keypoints === WHOLE_BODY,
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
          if (segments(props.values)) {
            props.renderer.render(props.scene, props.camera);
            return;
          }
          const supply: IAutoMovieRenderLandmarkSupply | undefined = find(
            props.values,
          );
          if (supply !== undefined) {
            drawLandmarks(scratch, props, supply.set, (): ILandmarkFigure[] =>
              placeLandmarks(props, supply),
            );
            return;
          }
          const landmarks: readonly AutoMovieRenderInspection.IPlacedLandmark[] =
            props.values.keypoints === WHOLE_BODY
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
        dispose: (): void => disposeLandmarkScratch(scratch),
      };
    },
    report: (
      scene: THREE.Scene,
      values: IAutoMovieInspectionPass.IValues,
    ): Pick<IAutoMovieDrawResult, "landmarkSet" | "undrawn"> => {
      if (segments(values)) return {};
      const supply: IAutoMovieRenderLandmarkSupply | undefined = find(values);
      const undrawn: string[] = listUndrawnBodies(
        scene,
        supply,
        supply === undefined ? hasPersonBones : undefined,
      );
      return {
        ...(supply === undefined ? {} : { landmarkSet: supply.set }),
        ...(undrawn.length === 0 ? {} : { undrawn }),
      };
    },
  };
}

/** The human set whose feet and face are points bound to a skin. */
const WHOLE_BODY: string = "coco-wholebody";

/** What the pass draws for every subject. */
const OWN: readonly IAutoMovieInspectionPass.IOption[] = [
  { id: "coco18", label: "COCO-18 with hands" },
  { id: WHOLE_BODY, label: "COCO whole body" },
  { id: "bone-segments", label: "every bone" },
];

/** Whether the skeletons are drawn as lines of the scene. */
function segments(values: IAutoMovieInspectionPass.IValues): boolean {
  return values.keypoints === "bone-segments";
}
