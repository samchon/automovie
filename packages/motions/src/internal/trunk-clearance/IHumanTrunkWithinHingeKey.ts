import type { IInfluenceKeyTime } from "../../authoring/internal/IInfluenceKeyTime";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";
import type { IHumanTrunkPoseWrist } from "../trunk-pose/IHumanTrunkPoseWrist";

/** The fitted hinge interval and the goals fully held at the key. */
export interface IHumanTrunkWithinHingeKey {
  key: IInfluenceKeyTime;
  beneath: IAutoMovieMotionHumanPosture;
  held: readonly (IHumanTrunkPoseWrist | undefined)[];
  low: number;
  high: number;
}
