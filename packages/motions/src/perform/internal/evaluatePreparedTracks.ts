import {
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedAim,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { blendHumanJoint } from "../../posture/internal/blendHumanJoint";
import {
  humanPostureHeading,
  humanPostureHeadingAngles,
} from "../../posture/internal/humanPostureHeading";
import type { IPreparedLimbJoints } from "./IPreparedLimbJoints";
import { clampPreparedJoint } from "./clampPreparedJoint";
import { closePreparedLimb } from "./closePreparedLimb";
import {
  readPreparedRotation,
  readPreparedScalar,
  readPreparedVector,
} from "./readPreparedCurve";

/*
 * Lay a motion's tracks over a posture at one second, in their order
 * (`AutoMovieMotionHumanEvaluator.sample`): each track returns the next posture.
 * A joint is clamped into the ranges the motion's limits narrow at the second.
 */
export function evaluatePreparedTracks(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  beneath: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  const tracks: readonly IAutoMovieMotionHumanPreparedTrack[] =
    props.motion.tracks.filter(
      (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
        track.from <= props.seconds &&
        props.seconds <= track.to &&
        (props.channels === undefined || reads(props.channels, track)),
    );
  // No track from the first limb's on moves a bone above a limb, so the frames
  // the limbs hang from are placed once, between the two passes.
  const first: number = tracks.findIndex(
    (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
      track.type === "limb",
  );
  const body: readonly IAutoMovieMotionHumanPreparedTrack[] =
    first === -1 ? tracks : tracks.slice(0, first);
  const limbs: readonly IAutoMovieMotionHumanPreparedTrack[] =
    first === -1 ? [] : tracks.slice(first);
  const stood: IAutoMovieMotionHumanPosture = body.reduce(
    (
      posture: IAutoMovieMotionHumanPosture,
      track: IAutoMovieMotionHumanPreparedTrack,
    ): IAutoMovieMotionHumanPosture => lay(props, posture, track),
    { ...beneath, limbs: {} },
  );
  if (limbs.length === 0) return stood;
  const bones: IAutoMovieSkeletonPoseResolution.IReading = placed(
    props.body,
    stood,
  );
  return limbs.reduce(
    (
      posture: IAutoMovieMotionHumanPosture,
      track: IAutoMovieMotionHumanPreparedTrack,
    ): IAutoMovieMotionHumanPosture =>
      track.type === "limb"
        ? close(props, posture, bones, track)
        : lay(props, posture, track),
    stood,
  );
}

/*
 * The posture with one track that closes no limb laid over it.
 */
function lay(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  track: IAutoMovieMotionHumanPreparedTrack,
): IAutoMovieMotionHumanPosture {
  if (track.type === "root") return place(props, posture, track);
  if (track.type === "joint") return turn(props, posture, track);
  if (track.type === "aim") return aim(props, posture, track);
  return posture;
}

/*
 * Whether a read of some channels needs a track: the root and the trunk carry
 * every channel but the root itself.
 */
function reads(
  channels: readonly AutoMovieMotionHumanChannel[],
  track: IAutoMovieMotionHumanPreparedTrack,
): boolean {
  if (track.type === "root") return true;
  if (track.type === "prop") return false;
  const written: AutoMovieMotionHumanChannel =
    track.type === "limb"
      ? track.limb
      : motionHumanChannel(
          track.type === "joint"
            ? track.bone
            : track.bones[track.bones.length - 1]!,
        );
  return written === "trunk"
    ? channels.some(
        (channel: AutoMovieMotionHumanChannel): boolean => channel !== "root",
      )
    : channels.includes(written);
}

/*
 * A track's weight at the second.
 */
function weight(
  track: IAutoMovieMotionHumanPreparedTrack,
  seconds: number,
): number {
  return (
    (track.weight === undefined
      ? 1
      : readPreparedScalar(track.weight, seconds)) *
    (track.mask === undefined ? 1 : readPreparedScalar(track.mask, seconds))
  );
}

/*
 * A place and a rotation carried from their live input's frame into the world.
 */
function carried(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  input: string | undefined,
  frame: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return input === undefined
    ? frame
    : AutoMovieEngineRigidTransform.compose(
        props.inputs[input]!.transform,
        frame,
      );
}

/*
 * The posture with the body's root placed, or moved and turned about its own
 * place by an adding track.
 */
function place(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  track: IAutoMovieMotionHumanPreparedRoot,
): IAutoMovieMotionHumanPosture {
  const read: IAutoMovieRigidTransform = {
    position: readPreparedVector(track.position, props.seconds),
    rotation: readPreparedRotation(track.rotation, props.seconds),
  };
  const beneath: IAutoMovieQuaternion = humanPostureHeading(posture);
  const at: IAutoMovieRigidTransform =
    track.blend === "add"
      ? {
          position: AutoMovieEngineVector3.add(posture.root, read.position),
          rotation: AutoMovieEngineQuaternion.multiply(read.rotation, beneath),
        }
      : carried(props, track.input, read);
  const share: number = weight(track, props.seconds);
  return share === 1
    ? { ...posture, root: at.position, ...humanPostureHeadingAngles(at.rotation) }
    : {
        ...posture,
        root: AutoMovieEngineVector3.lerp(posture.root, at.position, share),
        ...humanPostureHeadingAngles(
          AutoMovieEngineQuaternion.slerp(beneath, at.rotation, share),
        ),
      };
}

/*
 * The posture with a joint's angles written or added.
 */
function turn(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  track: IAutoMovieMotionHumanPreparedJoint,
): IAutoMovieMotionHumanPosture {
  const read: IAutoMovieVector3 = readPreparedVector(
    track.angles,
    props.seconds,
  );
  const share: number = weight(track, props.seconds);
  if (track.blend === "replace" && share === 1)
    return write(props, posture, {
      bone: track.bone,
      flexion: read.x,
      abduction: read.y,
      twist: read.z,
    });
  const beneath: readonly [number, number, number] = anglesOf(
    posture,
    track.bone,
  );
  const mixed: readonly [number, number, number] =
    track.blend === "add"
      ? [
          beneath[0] + share * read.x,
          beneath[1] + share * read.y,
          beneath[2] + share * read.z,
        ]
      : blendHumanJoint(
          props.body,
          track.bone,
          beneath,
          [read.x, read.y, read.z],
          share,
        );
  return write(
    props,
    posture,
    props.body.projection.values(track.bone, mixed[0], mixed[1], mixed[2]),
  );
}

/*
 * The posture with a limb closed on its goal.
 */
function close(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  bones: IAutoMovieSkeletonPoseResolution.IReading,
  track: IAutoMovieMotionHumanPreparedLimb,
): IAutoMovieMotionHumanPosture {
  const parent: IAutoMovieRigidTransform = frameOf(
    bones,
    props.body.chains[track.limb]!.parent!,
  );
  const local: IAutoMovieRigidTransform = {
    position: readPreparedVector(track.position, props.seconds),
    rotation: readPreparedRotation(track.rotation, props.seconds),
  };
  const goal: IAutoMovieRigidTransform =
    track.on === undefined
      ? carried(props, track.input, local)
      : AutoMovieEngineRigidTransform.compose(
          frameOf(placed(props.body, posture), track.on),
          local,
        );
  const closed: IPreparedLimbJoints = closePreparedLimb(
    props.body,
    track.limb,
    parent,
    {
      position: goal.position,
      rotation: goal.rotation,
      swivel: readPreparedScalar(track.swivel, props.seconds),
      twist: readPreparedScalar(track.twist, props.seconds),
    },
  );
  const share: number = weight(track, props.seconds);
  return [closed.upper, closed.lower, closed.end].reduce(
    (
      next: IAutoMovieMotionHumanPosture,
      joint: IAutoMovieJointPose,
    ): IAutoMovieMotionHumanPosture =>
      write(
        props,
        next,
        share === 1 ? joint : blended(props.body, next, joint, share),
      ),
    posture,
  );
}

/*
 * A joint's record part of the way from the angles beneath it, in range.
 */
function blended(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  joint: IAutoMovieJointPose,
  share: number,
): IAutoMovieJointPose {
  const mixed: readonly [number, number, number] = blendHumanJoint(
    body,
    joint.bone,
    anglesOf(posture, joint.bone),
    [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0],
    share,
  );
  return body.projection.values(joint.bone, mixed[0], mixed[1], mixed[2]);
}

/*
 * The posture with a chain turned toward its live input, from its root to its
 * last bone.
 */
function aim(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  track: IAutoMovieMotionHumanPreparedAim,
): IAutoMovieMotionHumanPosture {
  const target: IAutoMovieVector3 = props.inputs[track.input]!.transform.position;
  const share: number = weight(track, props.seconds);
  const last: AutoMovieHumanoidBone = track.bones[track.bones.length - 1]!;
  return track.bones.reduce((
    next: IAutoMovieMotionHumanPosture,
    bone: AutoMovieHumanoidBone,
    i: number,
  ): IAutoMovieMotionHumanPosture => {
    const bones: IAutoMovieSkeletonPoseResolution.IReading = placed(
      props.body,
      next,
    );
    const end: IAutoMovieRigidTransform = frameOf(bones, last);
    const joint: IAutoMovieRigidTransform = frameOf(bones, bone);
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target,
      joint.position,
    );
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.slerp(
      AutoMovieEngineQuaternion.identity(),
      AutoMovieEngineKinematics.aimRotation(
        aimedPoint(
          AutoMovieEngineVector3.subtract(
            AutoMovieEngineRigidTransform.point(
              end,
              track.point ?? { x: 0, y: 0, z: 0 },
            ),
            joint.position,
          ),
          AutoMovieEngineQuaternion.rotateVector(end.rotation, track.axis),
          AutoMovieEngineVector3.length(toward),
        ),
        toward,
      ),
      share * track.weights[i]!,
    );
    // The bone's own rotation J turns to J W^-1 R W, so its world rotation W
    // becomes R W.
    const world: IAutoMovieQuaternion = joint.rotation;
    const [flexion, abduction, twist] = anglesOf(next, bone);
    const own: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      props.body.poseResolution.joint({ bone, flexion, abduction, twist }),
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(world),
        AutoMovieEngineQuaternion.multiply(rotation, world),
      ),
    );
    return write(props, next, clampPreparedJoint(props.body, bone, own));
  }, posture);
}

/*
 * Where a line along a unit axis from an offset meets the sphere the target
 * turns on about a joint, both from that joint: the vector that, turned onto the
 * target, aims the line at it. A line that misses the sphere aims along its
 * axis. Ported from ozz-animation `744eb9d`,
 * `src/animation/runtime/ik_aim_job.cc`, `ComputeOffsettedForward`.
 */
function aimedPoint(
  offset: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  radius: number,
): IAutoMovieVector3 {
  const along: number = AutoMovieEngineVector3.dot(axis, offset);
  const square: number =
    radius * radius -
    (AutoMovieEngineVector3.dot(offset, offset) - along * along);
  return square < 0
    ? axis
    : AutoMovieEngineVector3.add(
        offset,
        AutoMovieEngineVector3.scale(axis, Math.sqrt(square) - along),
      );
}

/*
 * A joint's angles so far, clinical zero when no track wrote it.
 */
function anglesOf(
  posture: IAutoMovieMotionHumanPosture,
  bone: AutoMovieHumanoidBone,
): readonly [number, number, number] {
  return posture.joints[bone] ?? [0, 0, 0];
}

/*
 * The posture with a joint's record, inside the ranges the motion's
 * limits narrow at the second.
 */
function write(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  joint: IAutoMovieJointPose,
): IAutoMovieMotionHumanPosture {
  const ranges: readonly IAutoMovieMotionHumanLimits.IJoint[] =
    props.motion.limits.flatMap(
      (
        limit: IAutoMovieMotionHumanAuthoring.ILimit,
      ): IAutoMovieMotionHumanLimits.IJoint[] => {
        const range: IAutoMovieMotionHumanLimits.IJoint | undefined =
          limit.joints[joint.bone];
        return range !== undefined &&
          limit.from <= props.seconds &&
          props.seconds <= limit.to
          ? [range]
          : [];
      },
    );
  function held(
    axis: "flexion" | "abduction" | "twist",
    value: number | null,
  ): number {
    return ranges.reduce(
      (
        kept: number,
        range: IAutoMovieMotionHumanLimits.IJoint,
      ): number =>
        Math.min(
          Math.max(kept, range[axis]?.minimum ?? -Infinity),
          range[axis]?.maximum ?? Infinity,
        ),
      value ?? 0,
    );
  }
  return {
    ...posture,
    joints: {
      ...posture.joints,
      [joint.bone]: [
        held("flexion", joint.flexion),
        held("abduction", joint.abduction),
        held("twist", joint.twist),
      ],
    },
  };
}

/*
 * One bone's frame in a placed posture.
 */
function frameOf(
  bones: IAutoMovieSkeletonPoseResolution.IReading,
  bone: AutoMovieHumanoidBone,
): IAutoMovieRigidTransform {
  const frame: IAutoMovieResolvedBone = bones.bone(bones.index(bone));
  return { position: frame.worldPosition, rotation: frame.worldRotation };
}

/*
 * The bones of the posture written so far, placed once and read by index.
 */
function placed(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieSkeletonPoseResolution.IReading {
  const joints: IAutoMovieJointPose[] = (
    Object.keys(posture.joints) as AutoMovieHumanoidBone[]
  ).map((bone: AutoMovieHumanoidBone): IAutoMovieJointPose => {
    const [flexion, abduction, twist] = anglesOf(posture, bone);
    return { bone, flexion, abduction, twist };
  });
  const pose: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: AutoMovieEngineTransform.of(
      posture.root,
      humanPostureHeading(posture),
    ),
    joints,
  };
  return body.poseResolution.read(pose);
}
