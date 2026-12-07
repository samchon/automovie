import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanThrowObjectForm,
} from "@automovie/interface";

import { prepareHumanTrunkPoseFooting } from "../prepareHumanTrunkPoseFooting";
import { prepareHumanTrunkPosePlanted } from "../prepareHumanTrunkPosePlanted";
import type { StanceContext } from "./StanceContext";

/**
 * Prepare the two-foot bowling stance for a settled solo release. The pelvis
 * descends through knee flexion while the soles hold their entry placements.
 * The depth is a provisional share of leg length. Seiferheld et al.
 * (doi:10.3390/s23198284) distinguish support and release during the bowling
 * delivery. A carrier remains responsible for its own base and feet.
 */
export function prepareStance(
  context: Pick<IAutoMovieMotionHumanActionContext, StanceContext>,
  style: IAutoMovieMotionHumanThrowObjectForm.Style,
):
  | ((
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
    ) => IAutoMovieMotionHumanPosture)
  | undefined {
  if (style !== "bowling" || context.carrier !== undefined) return undefined;
  const { body, entry } = context;
  const depth: number = 0.2 * (body.measure.thigh + body.measure.shank);
  const feet = prepareHumanTrunkPoseFooting(body)(entry.posture);
  const planted = prepareHumanTrunkPosePlanted(body, ["left", "right"]);
  return (
    posture: IAutoMovieMotionHumanPosture,
    ratio: number,
  ): IAutoMovieMotionHumanPosture =>
    ratio === 0
      ? posture
      : planted(feet, {
          ...posture,
          root: { ...posture.root, y: posture.root.y - depth * ratio },
        });
}
