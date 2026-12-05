import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMoviePlantChain,
  IAutoMovieQuaternion,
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
  const parent: ReturnType<typeof preparePlacePreparedBone> =
    preparePlacePreparedBone(body, body.chains[track.limb]!.parent!);
  const close: ReturnType<typeof prepareClosePreparedLimb> =
    prepareClosePreparedLimb(body, track.limb);
  const chain: IAutoMoviePlantChain = body.chains[track.limb]!.chain;
  const mixes: boolean = track.weight !== undefined || track.mask !== undefined;
  const upper: ReturnType<typeof prepareMixPreparedJoint> =
    prepareMixPreparedJoint(body, chain.upper, mixes);
  const lower: ReturnType<typeof prepareMixPreparedJoint> =
    prepareMixPreparedJoint(body, chain.lower, mixes);
  const end: ReturnType<typeof prepareMixPreparedJoint> =
    prepareMixPreparedJoint(body, chain.effector, mixes);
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
    const closed: IPreparedLimbJoints = close(parent(posture), {
      position: goal.position,
      rotation: goal.rotation,
      swivel: swivel(t),
      twist: twist(t),
      ...(wrist === undefined ? {} : { wrist: wrist(t) }),
    });
    const whole: number = weight(t);
    return {
      ...posture,
      joints: {
        ...posture.joints,
        [chain.upper]: upper(
          posture.joints[chain.upper],
          [
            closed.upper.flexion ?? 0,
            closed.upper.abduction ?? 0,
            closed.upper.twist ?? 0,
          ],
          whole,
        ),
        [chain.lower]: lower(
          posture.joints[chain.lower],
          [
            closed.lower.flexion ?? 0,
            closed.lower.abduction ?? 0,
            closed.lower.twist ?? 0,
          ],
          whole,
        ),
        [chain.effector]: end(
          posture.joints[chain.effector],
          [
            closed.end.flexion ?? 0,
            closed.end.abduction ?? 0,
            closed.end.twist ?? 0,
          ],
          whole,
        ),
      },
    };
  };
}

/** Apply the sampled input's displacement to the nominal world-space goal. */
function prepareFollowInput(
  source: number,
  { reference, weight }: IAutoMovieMotionHumanPreparedLimb.IInputFollow,
): (
  t: number,
  inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
  nominal: IAutoMovieRigidTransform,
) => IAutoMovieRigidTransform {
  const shareAt: (t: number) => number = prepareReadPreparedScalar(weight);
  const relative: (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(reference);
  const rotation: IAutoMovieQuaternion = reference.rotation;
  return (t, inputs, nominal): IAutoMovieRigidTransform => {
    const share: number = Math.min(1, shareAt(t));
    if (share <= 0) return nominal;
    const live: IAutoMovieRigidTransform = inputs[source]!.transform;
    if (
      live.rotation.x === rotation.x &&
      live.rotation.y === rotation.y &&
      live.rotation.z === rotation.z &&
      live.rotation.w === rotation.w
    ) {
      if (AutoMovieEngineVector3.equals(live.position, reference.position))
        return nominal;
      return {
        position: AutoMovieEngineVector3.addScaled(
          nominal.position,
          AutoMovieEngineVector3.subtract(live.position, reference.position),
          share,
        ),
        rotation: nominal.rotation,
      };
    }
    const carried: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose(live)(relative(nominal));
    return share === 1
      ? carried
      : {
          position: AutoMovieEngineVector3.prepareLerp(nominal.position, carried.position)(
            share,
          ),
          rotation: AutoMovieEngineQuaternion.prepareSlerp(nominal.rotation, carried.rotation)(
            share,
          ),
        };
  };
}
