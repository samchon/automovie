import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMoviePlantChain,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPreparedLimbJoints } from "./IPreparedLimbJoints";
import { prepareCarryPreparedFrame } from "./prepareCarryPreparedFrame";
import { prepareClosePreparedLimb } from "./prepareClosePreparedLimb";
import { prepareMixPreparedJoint } from "./prepareMixPreparedJoint";
import { preparePlacePreparedBone } from "./preparePlacePreparedBone";
import { prepareReadPreparedLimbFrame } from "./prepareReadPreparedLimbFrame";
import { prepareReadPreparedScalar } from "./prepareReadPreparedScalar";
import { prepareReadPreparedVector } from "./prepareReadPreparedVector";
import { prepareReadPreparedWeight } from "./prepareReadPreparedWeight";
import { prepareFollowInput } from "./prepare-lay-prepared-limb/prepareFollowInput";

/**
 * Close a limb of the posture read on its goal's live frame.
 */
export function prepareLayPreparedLimb(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedLimb,
): (
  t: number,
  inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanPosture {
  const read: (t: number) => IAutoMovieRigidTransform =
    prepareReadPreparedLimbFrame(track);
  const swivel: (t: number) => number = prepareReadPreparedScalar(track.swivel);
  const twist: (t: number) => number = prepareReadPreparedScalar(track.twist);
  const wrist: ((t: number) => IAutoMovieVector3) | undefined =
    track.wrist === undefined
      ? undefined
      : prepareReadPreparedVector(track.wrist);
  const parent: ReturnType<typeof preparePlacePreparedBone> =
    preparePlacePreparedBone(body, body.chains[track.limb]!.parent!);
  const close: ReturnType<typeof prepareClosePreparedLimb> =
    prepareClosePreparedLimb(body, track.limb);
  const chain: IAutoMoviePlantChain = body.chains[track.limb]!.chain;
  const upperBone: IAutoMoviePlantChain["upper"] = chain.upper;
  const lowerBone: IAutoMoviePlantChain["lower"] = chain.lower;
  const endBone: IAutoMoviePlantChain["effector"] = chain.effector;
  const mixes: boolean = track.weight !== undefined || track.mask !== undefined;
  if (
    track.source === undefined &&
    track.on === undefined &&
    wrist === undefined &&
    !mixes
  ) {
    return (
      t: number,
      _inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => {
      const goal: IAutoMovieRigidTransform = read(t);
      const closed: IPreparedLimbJoints = close(parent(posture), {
        position: goal.position,
        rotation: goal.rotation,
        swivel: swivel(t),
        twist: twist(t),
      });
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...posture.joints,
      };
      joints[upperBone] = [
        closed.upper.flexion ?? 0,
        closed.upper.abduction ?? 0,
        closed.upper.twist ?? 0,
      ];
      joints[lowerBone] = [
        closed.lower.flexion ?? 0,
        closed.lower.abduction ?? 0,
        closed.lower.twist ?? 0,
      ];
      joints[endBone] = [
        closed.end.flexion ?? 0,
        closed.end.abduction ?? 0,
        closed.end.twist ?? 0,
      ];
      return { ...posture, joints };
    };
  }
  const weight: (t: number) => number = prepareReadPreparedWeight(track);
  const carry: ReturnType<typeof prepareCarryPreparedFrame> =
    prepareCarryPreparedFrame(track.source);
  const follow: ReturnType<typeof prepareFollowInput> | undefined =
    track.inputFollow === undefined || track.source === undefined
      ? undefined
      : prepareFollowInput(track.source, track.inputFollow);
  const on: ReturnType<typeof preparePlacePreparedBone> | undefined =
    track.on === undefined
      ? undefined
      : preparePlacePreparedBone(body, track.on);
  const upper: ReturnType<typeof prepareMixPreparedJoint> =
    prepareMixPreparedJoint(body, upperBone, mixes);
  const lower: ReturnType<typeof prepareMixPreparedJoint> =
    prepareMixPreparedJoint(body, lowerBone, mixes);
  const end: ReturnType<typeof prepareMixPreparedJoint> =
    prepareMixPreparedJoint(body, endBone, mixes);
  return (
    t: number,
    inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const local: IAutoMovieRigidTransform = read(t);
    const goal: IAutoMovieRigidTransform =
      follow !== undefined
        ? follow(t, inputs, local)
        : on === undefined
          ? carry(inputs, local)
          : AutoMovieEngineRigidTransform.prepareCompose(on(posture))(local);
    const closed: IPreparedLimbJoints = close(
      parent(posture),
      wrist === undefined
        ? {
            position: goal.position,
            rotation: goal.rotation,
            swivel: swivel(t),
            twist: twist(t),
          }
        : {
            position: goal.position,
            rotation: goal.rotation,
            swivel: swivel(t),
            twist: twist(t),
            wrist: wrist(t),
          },
    );
    const whole: number = weight(t);
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    joints[upperBone] = upper(
      joints[upperBone],
      [
        closed.upper.flexion ?? 0,
        closed.upper.abduction ?? 0,
        closed.upper.twist ?? 0,
      ],
      whole,
    );
    joints[lowerBone] = lower(
      joints[lowerBone],
      [
        closed.lower.flexion ?? 0,
        closed.lower.abduction ?? 0,
        closed.lower.twist ?? 0,
      ],
      whole,
    );
    joints[endBone] = end(
      joints[endBone],
      [
        closed.end.flexion ?? 0,
        closed.end.abduction ?? 0,
        closed.end.twist ?? 0,
      ],
      whole,
    );
    return { ...posture, joints };
  };
}
