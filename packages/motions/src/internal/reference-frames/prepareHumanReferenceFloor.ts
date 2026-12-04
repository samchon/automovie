import type { IAutoMovieMotionHumanFrame, IAutoMovieVector3 } from "@automovie/interface";
import type { IHumanFramePrepared } from "../../posture/internal/IHumanFramePrepared";
import { humanFrameForward } from "../../posture/internal/humanFrameForward";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";
import { prepareHumanFrame as prepareFloorFrame } from "../../posture/internal/prepareHumanFrame";

/** Copy an authored floor origin and prepare its orientation and frame reads. */
export function prepareHumanReferenceFloor(origin: IAutoMovieVector3, yaw: number): IAutoMovieMotionHumanFrame.IFloor {
  const prepared: IHumanFramePrepared = prepareFloorFrame({ origin, yaw });
  return {
    origin: { x: origin.x, y: origin.y, z: origin.z },
    yaw,
    forward: humanFrameForward(yaw),
    turn: humanFrameTurn(yaw),
    point: (
      local: IAutoMovieVector3,
      at?: IAutoMovieVector3,
    ): IAutoMovieVector3 => prepared.point(local, at),
    local: (world: IAutoMovieVector3): IAutoMovieVector3 =>
      prepared.local(world),
    direction: (local: IAutoMovieVector3): IAutoMovieVector3 =>
      prepared.direction(local),
  };
}
