import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { aimPreparedPoint } from "./aimPreparedPoint";
import { placePreparedBone } from "./placePreparedBone";
import { readPreparedWeight } from "./readPreparedWeight";
import { turnPreparedJoint } from "./turnPreparedJoint";

/*
 * Turn a chain of the posture read toward its live input, from its root to its
 * last bone, each bone by its weight of the turn that remains (ozz-animation
 * `744eb9d`, `samples/look_at/sample_look_at.cc`).
 */
export function layPreparedAim(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  track: IAutoMovieMotionHumanPreparedAim,
): void {
  const target: IAutoMovieVector3 =
    props.inputs[track.source!]!.transform.position;
  const share: number = readPreparedWeight(track, props.seconds);
  const last: AutoMovieHumanoidBone = track.bones[track.bones.length - 1]!;
  for (let i: number = 0; i < track.bones.length; ++i) {
    const end: IAutoMovieRigidTransform = placePreparedBone(
      props.body,
      posture,
      last,
    );
    const joint: IAutoMovieRigidTransform = placePreparedBone(
      props.body,
      posture,
      track.bones[i]!,
    );
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target,
      joint.position,
    );
    turnPreparedJoint(
      props,
      posture,
      track.bones[i]!,
      joint.rotation,
      AutoMovieEngineQuaternion.slerp(
        AutoMovieEngineQuaternion.identity(),
        AutoMovieEngineKinematics.aimRotation(
          aimPreparedPoint(
            AutoMovieEngineVector3.subtract(
              track.point === undefined
                ? end.position
                : AutoMovieEngineRigidTransform.point(end, track.point),
              joint.position,
            ),
            AutoMovieEngineQuaternion.rotateVector(end.rotation, track.axis),
            AutoMovieEngineVector3.length(toward),
          ),
          toward,
        ),
        share * track.weights[i]!,
      ),
    );
  }
}
