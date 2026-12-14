import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { aimPreparedPoint } from "../human-performance-aim/aimPreparedPoint";
import type { IBone } from "./prepare-lay-prepared-aim/IBone";
import { preparePlacePreparedBone } from "./preparePlacePreparedBone";
import { prepareReadPreparedWeight } from "./prepareReadPreparedWeight";
import { prepareTurnPreparedJoint } from "./prepareTurnPreparedJoint";

/**
 * Turn a chain of the posture read toward its live input, from its root to its
 * last bone, each bone by its weight of the turn that remains (ozz-animation
 * `744eb9d`, `samples/look_at/sample_look_at.cc`).
 */
export function prepareLayPreparedAim(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedAim,
): (
  t: number,
  inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const { point, axis }: IAutoMovieMotionHumanPreparedAim = track;
  const source: number = track.source!;
  const weight: (t: number) => number = prepareReadPreparedWeight(track);
  const bones: readonly IBone[] = track.chain.map(
    ({ bone, weight }: IAutoMovieMotionHumanPreparedAim.ILink): IBone => ({
      bone,
      place: preparePlacePreparedBone(body, bone),
      turn: prepareTurnPreparedJoint(body, bone),
      weight,
    }),
  );
  const last: IBone["place"] = bones[bones.length - 1]!.place;
  const identity: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity();
  return (
    t: number,
    inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const target: IAutoMovieVector3 = inputs[source]!.transform.position;
    const whole: number = weight(t);
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    const laid: IAutoMovieMotionHumanPosture = { ...posture, joints };
    for (const bone of bones) {
      const end: IAutoMovieRigidTransform = last(laid);
      const joint: IAutoMovieRigidTransform = bone.place(laid);
      const toward: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        target,
        joint.position,
      );
      joints[bone.bone] = bone.turn(
        joints[bone.bone],
        joint.rotation,
        AutoMovieCoreQuaternion.prepareSlerp(
          identity,
          AutoMovieCoreMath.prepareRotationBetween(
            aimPreparedPoint(
              AutoMovieCoreVector3.subtract(
                point === undefined
                  ? end.position
                  : AutoMovieCoreRigidTransform.preparePoint(end)(point),
                joint.position,
              ),
              AutoMovieCoreQuaternion.rotateVector(end.rotation, axis),
              AutoMovieCoreVector3.length(toward),
            ),
          )(toward),
        )(whole * bone.weight),
      );
    }
    return laid;
  };
}
