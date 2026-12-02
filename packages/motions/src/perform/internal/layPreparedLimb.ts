import { AutoMovieEngineRigidTransform } from "@automovie/engine";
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
import { prepareCarryPreparedFrame } from "./carryPreparedFrame";
import { prepareClosePreparedLimb } from "./closePreparedLimb";
import { prepareMixPreparedJoint } from "./mixPreparedJoint";
import { preparePlacePreparedBone } from "./placePreparedBone";
import { prepareReadPreparedRotation } from "./readPreparedRotation";
import { prepareReadPreparedScalar } from "./readPreparedScalar";
import { prepareReadPreparedVector } from "./readPreparedVector";
import { prepareReadPreparedWeight } from "./readPreparedWeight";

/*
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
  const position: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(
    track.position,
  );
  const rotation: (t: number) => IAutoMovieQuaternion =
    prepareReadPreparedRotation(track.rotation);
  const swivel: (t: number) => number = prepareReadPreparedScalar(track.swivel);
  const twist: (t: number) => number = prepareReadPreparedScalar(track.twist);
  const weight: (t: number) => number = prepareReadPreparedWeight(track);
  const carry: ReturnType<typeof prepareCarryPreparedFrame> =
    prepareCarryPreparedFrame(track.source);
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
    const local: IAutoMovieRigidTransform = {
      position: position(t),
      rotation: rotation(t),
    };
    const goal: IAutoMovieRigidTransform =
      on === undefined
        ? carry(inputs, local)
        : AutoMovieEngineRigidTransform.prepareCompose(on(posture))(local);
    const closed: IPreparedLimbJoints = close(parent(posture), {
      position: goal.position,
      rotation: goal.rotation,
      swivel: swivel(t),
      twist: twist(t),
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
