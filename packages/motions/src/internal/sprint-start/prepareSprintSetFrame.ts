import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import type { ISprintFrameFeetEntry } from "./ISprintFrameFeetEntry";

/** Read the world frame that aligns the hands and both blocks with the starting line. */
export function prepareSprintSetFrame(
  body: IAutoMovieMotionHumanBody,
  feet: Record<AutoMovieHumanSide, ISprintFrameFeetEntry>,
  yaw: number,
): IAutoMovieMotionHumanFrame {
  const rest: IAutoMovieVector3 = AutoMovieCoreVector3.prepareLerp(
    body.rest[AutoMovieCoreBoneIndex.leftFoot]!,
    body.rest[AutoMovieCoreBoneIndex.rightFoot]!,
  )(0.5);
  const ankles: IAutoMovieVector3 = AutoMovieCoreVector3.prepareLerp(
    feet.left.ankle,
    feet.right.ankle,
  )(0.5);
  const offset: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw,
  })({ x: rest.x, y: 0, z: rest.z });
  return {
    origin: { x: ankles.x - offset.x, y: 0, z: ankles.z - offset.z },
    yaw,
  };
}
