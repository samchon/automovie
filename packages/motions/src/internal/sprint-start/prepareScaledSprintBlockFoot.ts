import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootPivotPlacement } from "../../posture/internal/prepareHumanFootPivotPlacement";

/** Place the ball of the foot at a scaled distance behind the start line. */
export function prepareScaledSprintBlockFoot(
  body: IAutoMovieMotionHumanBody,
  yaw: number,
  world: (point: IAutoMovieVector3) => IAutoMovieVector3,
  side: AutoMovieHumanSide,
  face: number,
): (behind: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const pivot: ReturnType<typeof prepareHumanFootPivotPlacement> =
    prepareHumanFootPivotPlacement(body, side, {
      type: "socket",
      socket: "ball",
    });
  const x: number =
    body.rest[
      side === "left"
        ? AutoMovieEngineBoneIndex.leftUpperLeg
        : AutoMovieEngineBoneIndex.rightUpperLeg
    ]!.x;
  const line: number = body.measure.footLength;
  return (behind: number): IAutoMovieMotionHumanFoot.IPlacement =>
    pivot(world({ x, y: 0, z: line - behind }), yaw, -face);
}
