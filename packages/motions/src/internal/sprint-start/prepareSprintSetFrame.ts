import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";

/** Read the world frame that aligns the hands and both blocks with the starting line. */
export function prepareSprintSetFrame(
  body: IAutoMovieMotionHumanBody,
  feet: Record<AutoMovieHumanSide, IFrameFeetEntry>,
  yaw: number,
): IAutoMovieMotionHumanFrame {
  const rest: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    body.rest[AutoMovieEngineBoneIndex.leftFoot]!,
    body.rest[AutoMovieEngineBoneIndex.rightFoot]!,
  )(0.5);
  const ankles: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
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

/**
 * The record of `IFrameFeetEntry`'s site.
 */
type IFrameFeetEntry = { ankle: IAutoMovieVector3 };
