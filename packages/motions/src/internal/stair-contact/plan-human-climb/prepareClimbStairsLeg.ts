import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootOffset } from "../../jump/prepareHumanFootOffset";
import { type IClimbStairsFeetFoot } from "../IClimbStairsFeetFoot";
import { type IClimbStairsPrintsPrints } from "../IClimbStairsPrintsPrints";
import { preparePlaceClimbStairsToes } from "../preparePlaceClimbStairsToes";
import type { ClimbStairsLeg } from "./ClimbStairsLeg";
import type { IClimbStairsLegStep } from "./IClimbStairsLegStep";

/**
 * One leg of the climb, its heel risen about the ball by the toes' prepared
 * extension.
 */
export function prepareClimbStairsLeg(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  goal: IClimbStairsPrintsPrints["goals"]["left"],
  yaw: number,
  extension: (t: number) => number[],
): ClimbStairsLeg {
  const contact: IAutoMovieVector3 = prepareHumanFootOffset(
    body,
    side,
    "mtp",
  )();
  const place: ReturnType<typeof preparePlaceClimbStairsToes> =
    preparePlaceClimbStairsToes(body, side);
  return (
    t: number,
    root: IAutoMovieVector3,
    foot: IClimbStairsFeetFoot,
  ): IClimbStairsLegStep => {
    const flexion: number = Math.max(0, extension(t)[0]!);
    return {
      toes: flexion === 0 ? undefined : [flexion, 0, 0],
      goal: {
        ...goal(
          { root, yaw },
          place(foot.placement, flexion),
          foot.print !== undefined,
        ),
        contact,
      },
    };
  };
}
