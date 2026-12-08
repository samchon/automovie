import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootPoint } from "../../dance-choreography/prepareHumanFootPoint";
import { type IWalkFootSwing } from "../../walk-foot-contacts/IWalkFootSwing";

export function prepareTerrainClearance(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  height: (point: IAutoMovieVector3) => number,
): NonNullable<IWalkFootSwing["clearanceAt"]> {
  const heel: ReturnType<typeof prepareHumanFootPoint> = prepareHumanFootPoint(
    body,
    side,
    "heel",
  );
  const toe: ReturnType<typeof prepareHumanFootPoint> = prepareHumanFootPoint(
    body,
    side,
    "toe",
  );
  const heelAt: ReturnType<typeof heel> = heel();
  return (foot, toes): number => {
    const back: IAutoMovieVector3 = heelAt(foot);
    const front: IAutoMovieVector3 = toe(toes)(foot);
    return Math.min(back.y - height(back), front.y - height(front));
  };
}
