import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMoviePlantChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareBendPreparedLimb } from "./prepareBendPreparedLimb";
import { prepareMixPreparedJoint } from "./prepareMixPreparedJoint";
import { preparePlacePreparedBone } from "./preparePlacePreparedBone";
import { prepareReadLimbAngle } from "./prepareReadLimbAngle";
import { prepareReadPreparedLimbFrame } from "./prepareReadPreparedLimbFrame";
import { prepareReadPreparedVector } from "./prepareReadPreparedVector";
import { prepareReadPreparedWeight } from "./prepareReadPreparedWeight";

/**
 * Write the requested ancestors of an unrequested wrist or ankle in a
 * world-space frame. The end attitude can only affect them by moving a pivot.
 * No distal joint or wrist-angle curve participates in this projection.
 */
export function prepareWritePreparedLimbPrefix(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedLimb,
  withLower: boolean,
): (t: number, posture: IAutoMovieMotionHumanPosture) => void {
  const chain: IAutoMoviePlantChain = body.chains[track.limb]!.chain;
  const parent: ReturnType<typeof preparePlacePreparedBone> =
    preparePlacePreparedBone(body, body.chains[track.limb]!.parent!);
  const frame: ReturnType<typeof prepareReadPreparedLimbFrame> | undefined =
    track.pivot === undefined ? undefined : prepareReadPreparedLimbFrame(track);
  const point: (t: number) => IAutoMovieVector3 = frame === undefined
    ? prepareReadPreparedVector(track.position)
    : (t: number): IAutoMovieVector3 => frame(t).position;
  const swivel: (t: number) => number = prepareReadLimbAngle(track.swivel).read;
  const { read: twist, constant }: ReturnType<typeof prepareReadLimbAngle> =
    prepareReadLimbAngle(track.twist);
  const mixes: boolean = track.weight !== undefined || track.mask !== undefined;
  const weight: (t: number) => number = prepareReadPreparedWeight(track);
  const upper: ReturnType<typeof prepareMixPreparedJoint> =
    prepareMixPreparedJoint(body, chain.upper, mixes);
  const lower: ReturnType<typeof prepareMixPreparedJoint> | undefined =
    withLower ? prepareMixPreparedJoint(body, chain.lower, mixes) : undefined;
  const bend: (frame: IAutoMovieRigidTransform, goal: IGoal) => void = prepareBendPreparedLimb(
    body,
    track.limb,
    constant === undefined ? 0 : (constant * 180) / Math.PI,
    withLower,
    write,
  );
  return (t: number, posture: IAutoMovieMotionHumanPosture): void =>
    bend(parent(posture), {
      position: point(t),
      swivel: swivel(t),
      twist: twist(t),
      weight: weight(t),
      joints: posture.joints,
    });

  function write(
    { joints, weight }: IGoal,
    _frame: IAutoMovieQuaternion,
    first: IAutoMovieJointPose,
    second: IAutoMovieJointPose | undefined,
  ): void {
    joints[chain.upper] = upper(
      joints[chain.upper],
      [first.flexion ?? 0, first.abduction ?? 0, first.twist ?? 0],
      weight,
    );
    if (second !== undefined)
      joints[chain.lower] = lower!(
        joints[chain.lower],
        [second.flexion ?? 0, second.abduction ?? 0, second.twist ?? 0],
        weight,
      );
  }
}

interface IGoal {
  position: IAutoMovieVector3;
  swivel: number;
  twist: number;
  weight: number;
  joints: IAutoMovieMotionHumanPosture["joints"];
}
