import { AutoMovieCoreRigidTransform } from "@automovie/core";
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
import { prepareFollowInput } from "./prepare-lay-prepared-limb/prepareFollowInput";
import { prepareCarryPreparedFrame } from "./prepareCarryPreparedFrame";
import { prepareClosePreparedLimb } from "./prepareClosePreparedLimb";
import { prepareMixPreparedJoint } from "./prepareMixPreparedJoint";
import { preparePlacePreparedBone } from "./preparePlacePreparedBone";
import { prepareReadLimbAngle } from "./prepareReadLimbAngle";
import { prepareReadPreparedLimbFrame } from "./prepareReadPreparedLimbFrame";
import { prepareReadPreparedVector } from "./prepareReadPreparedVector";
import { prepareReadPreparedWeight } from "./prepareReadPreparedWeight";

/**
 * Write one limb into a posture whose joint table the caller owns.
 */
export function prepareWritePreparedLimb(
  body: IAutoMovieMotionHumanBody,
  track: IAutoMovieMotionHumanPreparedLimb,
): (
  t: number,
  inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
  posture: IAutoMovieMotionHumanPosture,
) => void {
  // A rigid carrier places a point without the local wrist's attitude.
  // A pivot needs that attitude, and weighted follow uses a full frame.
  const source: number | undefined = track.source;
  const point: ReturnType<typeof prepareReadPreparedVector> | undefined =
    track.wrist !== undefined && track.pivot === undefined &&
    (source === undefined || track.inputFollow === undefined)
      ? prepareReadPreparedVector(track.position)
      : undefined;
  const read: ReturnType<typeof prepareReadPreparedLimbFrame> | undefined =
    point === undefined ? prepareReadPreparedLimbFrame(track) : undefined;
  const swivel: (t: number) => number = prepareReadLimbAngle(track.swivel).read;
  const { read: twist, constant }: ReturnType<typeof prepareReadLimbAngle> =
    prepareReadLimbAngle(track.twist);
  const wrist: ((t: number) => IAutoMovieVector3) | undefined =
    track.wrist === undefined
      ? undefined
      : prepareReadPreparedVector(track.wrist);
  const parent: ReturnType<typeof preparePlacePreparedBone> =
    preparePlacePreparedBone(body, body.chains[track.limb]!.parent!);
  const close: ReturnType<typeof prepareClosePreparedLimb> =
    prepareClosePreparedLimb(
      body,
      track.limb,
      constant === undefined ? 0 : (constant * 180) / Math.PI,
    );
  const chain: IAutoMoviePlantChain = body.chains[track.limb]!.chain;
  const upperBone: IAutoMoviePlantChain["upper"] = chain.upper;
  const lowerBone: IAutoMoviePlantChain["lower"] = chain.lower;
  const endBone: IAutoMoviePlantChain["effector"] = chain.effector;
  const mixes: boolean = track.weight !== undefined || track.mask !== undefined;
  const world: boolean = source === undefined && track.on === undefined;
  function closeWorld(
    t: number,
    posture: IAutoMovieMotionHumanPosture,
  ): IPreparedLimbJoints {
    if (point !== undefined)
      return close(parent(posture), {
        position: point(t),
        wrist: wrist!(t),
        swivel: swivel(t),
        twist: twist(t),
      });
    const goal: IAutoMovieRigidTransform = read!(t);
    return close(parent(posture), {
      position: goal.position,
      rotation: goal.rotation,
      swivel: swivel(t),
      twist: twist(t),
      ...(wrist === undefined ? {} : { wrist: wrist(t) }),
    });
  }
  if (world && !mixes) {
    return (
      t: number,
      _inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
      posture: IAutoMovieMotionHumanPosture,
    ): void => {
      const closed: IPreparedLimbJoints = closeWorld(t, posture);
      const joints: IAutoMovieMotionHumanPosture["joints"] = posture.joints;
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
    };
  }
  const weight: (t: number) => number = prepareReadPreparedWeight(track);
  const carry: ReturnType<typeof prepareCarryPreparedFrame> | undefined =
    point === undefined && source !== undefined && track.inputFollow === undefined
      ? prepareCarryPreparedFrame(source)
      : undefined;
  const follow: ReturnType<typeof prepareFollowInput> | undefined =
    track.inputFollow === undefined || source === undefined
      ? undefined
      : prepareFollowInput(source, track.inputFollow);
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
  ): void => {
    const closed: IPreparedLimbJoints = world
      ? closeWorld(t, posture)
      : closeLive(t, inputs, posture);
    const whole: number = weight(t);
    const joints: IAutoMovieMotionHumanPosture["joints"] = posture.joints;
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
  };

  function closeLive(
    t: number,
    inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
    posture: IAutoMovieMotionHumanPosture,
  ): IPreparedLimbJoints {
    if (point !== undefined) {
      const local: IAutoMovieVector3 = point(t);
      const frame: IAutoMovieRigidTransform =
        on === undefined ? inputs[source!]!.transform : on(posture);
      const position: IAutoMovieVector3 = AutoMovieCoreRigidTransform.preparePoint(frame)(
        local,
      );
      return close(parent(posture), {
        position,
        wrist: wrist!(t),
        swivel: swivel(t),
        twist: twist(t),
      });
    }
    const local: IAutoMovieRigidTransform = read!(t);
    const goal: IAutoMovieRigidTransform =
      follow !== undefined
        ? follow(t, inputs, local)
        : on === undefined
          ? carry!(inputs, local)
          : AutoMovieCoreRigidTransform.prepareCompose(on(posture))(local);
    return close(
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
  }
}
