import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTargetGrid,
  IAutoMovieMotionHumanTargetGridGrid,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHumanTargetFallback } from "../reference-frames/prepareHumanTargetFallback";
import { preparePlaceHumanTargetGrid } from "../target-grid/preparePlaceHumanTargetGrid";

/**
 * A named grid place of the air around a posture, world metres: the heights
 * are the standing body's above the floor, and the distance and the lateral
 * are read from the floor point the pelvis stands over.
 * Parameter body: The body.
 * Parameter side: The hand, which the lateral names mirror by.
 * Parameter grid: The grid names.
 * Parameter nudge: A nudge in arm lengths; none when absent.
 * Returns: The reader of the point from the posture the place is read around,
 * as written so far.
 */
export function prepareHumanPlacedGrid(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  grid: IAutoMovieMotionHumanTargetGridGrid,
  nudge?: IAutoMovieMotionHumanTargetGrid.INudge,
): (
  posture: Pick<
    IAutoMovieMotionHumanPosture,
    "root" | "yaw" | "pitch" | "roll"
  >,
) => IAutoMovieVector3 {
  const rest: IAutoMovieVector3 = body.rest[AutoMovieCoreBoneIndex.hips]!;
  const place: ReturnType<typeof prepareHumanTargetFallback> =
    prepareHumanTargetFallback(
      body,
      preparePlaceHumanTargetGrid(
        body,
        side,
      )(nudge === undefined ? grid : { at: grid, nudge }),
    );
  return (
    posture: Pick<
      IAutoMovieMotionHumanPosture,
      "root" | "yaw" | "pitch" | "roll"
    >,
  ): IAutoMovieVector3 => {
    const hips: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      posture.root,
      AutoMovieCoreQuaternion.rotateVector(humanPostureHeading(posture), rest),
    );
    const standing: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      humanPostureHeading({ yaw: posture.yaw, pitch: 0, roll: 0 }),
      rest,
    );
    return place({
      root: AutoMovieCoreVector3.subtract(hips, standing),
      yaw: posture.yaw,
    }).point;
  };
}
