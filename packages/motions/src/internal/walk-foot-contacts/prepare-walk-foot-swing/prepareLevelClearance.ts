import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { prepareHumanArticulatedFootHeight } from "../../foot-support/prepareHumanArticulatedFootHeight";
import { prepareHumanFootHeight } from "../../foot-support/prepareHumanFootHeight";
import type { IWalkFootSwing } from "../IWalkFootSwing";

export function prepareLevelClearance(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): NonNullable<IWalkFootSwing["clearanceAt"]> {
  const heel: ReturnType<typeof prepareHumanFootHeight> =
    prepareHumanFootHeight(body, side, "heel");
  const toe: ReturnType<typeof prepareHumanArticulatedFootHeight> =
    prepareHumanArticulatedFootHeight(body, side, "toe");
  return (foot, toes): number => Math.min(toe(toes)(foot), heel(foot));
}
