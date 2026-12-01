import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLevel,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { placePreparedBone } from "./placePreparedBone";
import { readPreparedWeight } from "./readPreparedWeight";
import { turnPreparedJoint } from "./turnPreparedJoint";

/*
 * Turn a bone of the posture read by the shortest arc that brings its axis onto
 * the world direction it keeps, by the track's weight of that arc.
 */
export function layPreparedLevel(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  track: IAutoMovieMotionHumanPreparedLevel,
): void {
  const world: IAutoMovieQuaternion = placePreparedBone(
    props.body,
    posture,
    track.bone,
  ).rotation;
  turnPreparedJoint(
    props,
    posture,
    track.bone,
    world,
    AutoMovieEngineQuaternion.slerp(
      AutoMovieEngineQuaternion.identity(),
      AutoMovieEngineKinematics.aimRotation(
        AutoMovieEngineQuaternion.rotateVector(world, track.axis),
        track.toward,
      ),
      readPreparedWeight(track, props.seconds),
    ),
  );
}
