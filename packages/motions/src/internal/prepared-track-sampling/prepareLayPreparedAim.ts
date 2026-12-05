import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { aimPreparedPoint } from "../human-performance-aim/aimPreparedPoint";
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
  const identity: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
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
      const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        target,
        joint.position,
      );
      joints[bone.bone] = bone.turn(
        joints[bone.bone],
        joint.rotation,
        AutoMovieEngineQuaternion.prepareSlerp(
          identity,
          AutoMovieEngineMath.prepareRotationBetween(
            aimPreparedPoint(
              AutoMovieEngineVector3.subtract(
                point === undefined
                  ? end.position
                  : AutoMovieEngineRigidTransform.preparePoint(end)(point),
                joint.position,
              ),
              AutoMovieEngineQuaternion.rotateVector(end.rotation, axis),
              AutoMovieEngineVector3.length(toward),
            ),
          )(toward),
        )(whole * bone.weight),
      );
    }
    return laid;
  };
}

/**
 * One bone of the chain aimed.
 */
interface IBone {
  /** The bone. */
  bone: AutoMovieHumanoidBone;

  /** Its world frame in a posture. */
  place: ReturnType<typeof preparePlacePreparedBone>;

  /** Its turn from the angles beneath it. */
  turn: ReturnType<typeof prepareTurnPreparedJoint>;

  /** Its weight of the turn that remains. */
  weight: number;
}
