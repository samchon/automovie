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
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { blendHumanJoint } from "../../posture/internal/blendHumanJoint";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import type { IPreparedLimbJoints } from "./IPreparedLimbJoints";
import { clampPreparedJoint } from "./clampPreparedJoint";
import { closePreparedLimb } from "./closePreparedLimb";
import {
  readPreparedRotation,
  readPreparedScalar,
  readPreparedVector,
} from "./readPreparedCurve";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeading";

/*
 * Lay a motion's tracks over a posture at one second, in their order
 * (`AutoMovieMotionHumanEvaluator.sample`). The posture given is left as it is.
 * A joint is clamped into the ranges the motion's limits narrow at the second.
 */
export function evaluatePreparedTracks(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  beneath: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  const posture: IAutoMovieMotionHumanPosture = {
    ...beneath,
    joints: { ...beneath.joints },
    limbs: {},
  };
  const tracks: readonly IAutoMovieMotionHumanPreparedTrack[] =
    props.motion.tracks.filter(
      (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
        track.from <= props.seconds &&
        props.seconds <= track.to &&
        (props.channels === undefined || reads(props.channels, track)),
    );
  // No track from the first limb's on moves a bone above a limb, so the frames
  // the limbs hang from are placed once, below them all.
  const first: number = tracks.findIndex(
    (track: IAutoMovieMotionHumanPreparedTrack): boolean =>
      track.type === "limb",
  );
  if (first === -1) {
    for (const track of tracks) lay(props, posture, track);
    return posture;
  }
  for (const track of tracks.slice(0, first)) lay(props, posture, track);
  const parents: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    placed(props.body, posture, PARENTS);
  for (const track of tracks.slice(first))
    if (track.type === "limb") close(props, posture, parents, track);
    else lay(props, posture, track);
  return posture;
}

/*
 * Lay one track that closes no limb.
 */
function lay(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  track: IAutoMovieMotionHumanPreparedTrack,
): void {
  if (track.type === "root") place(props, posture, track);
  else if (track.type === "joint") turn(props, posture, track);
  else if (track.type === "aim") aim(props, posture, track);
}

/*
 * The bones the four limbs hang from.
 */
const PARENTS: ReadonlySet<AutoMovieHumanoidBone> = new Set([
  "hips",
  "leftShoulder",
  "rightShoulder",
]);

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
 * Place the body's root.
 */
function place(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  track: IAutoMovieMotionHumanPreparedRoot,
): void {
  const at: IAutoMovieRigidTransform = carried(props, track.input, {
    position: readPreparedVector(track.position, props.seconds),
    rotation: readPreparedRotation(track.rotation, props.seconds),
  });
  const share: number = weight(track, props.seconds);
  const position: IAutoMovieVector3 =
    share === 1
      ? at.position
      : AutoMovieEngineVector3.lerp(posture.root, at.position, share);
  const heading: Pick<IAutoMovieMotionHumanPosture, "yaw" | "pitch" | "roll"> =
    humanPostureHeadingAngles(
      share === 1
        ? at.rotation
        : AutoMovieEngineQuaternion.slerp(
            humanPostureHeading(posture),
            at.rotation,
            share,
          ),
    );
  posture.root = position;
  posture.yaw = heading.yaw;
  posture.pitch = heading.pitch;
  posture.roll = heading.roll;
}

/*
 * Write or add a joint's angles.
 */
function turn(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  track: IAutoMovieMotionHumanPreparedJoint,
): void {
  const read: IAutoMovieVector3 = readPreparedVector(
    track.angles,
    props.seconds,
  );
  const share: number = weight(track, props.seconds);
  if (track.blend === "replace" && share === 1) {
    write(props, posture, {
      bone: track.bone,
      flexion: read.x,
      abduction: read.y,
      twist: read.z,
    });
    return;
  }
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
  write(
    props,
    posture,
    props.body.projection.values(track.bone, mixed[0], mixed[1], mixed[2]),
  );
}

/*
 * Close a limb on its goal.
 */
function close(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  parents: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  track: IAutoMovieMotionHumanPreparedLimb,
): void {
  const chain: IAutoMoviePlantChain = props.body.chains[track.limb]!.chain;
  const parent: IAutoMovieResolvedBone = parents.get(
    props.body.bones.get(chain.upper)!.parent!,
  )!;
  const local: IAutoMovieRigidTransform = {
    position: readPreparedVector(track.position, props.seconds),
    rotation: readPreparedRotation(track.rotation, props.seconds),
  };
  const goal: IAutoMovieRigidTransform =
    track.on === undefined
      ? carried(props, track.input, local)
      : AutoMovieEngineRigidTransform.compose(
          frameOf(props.body, posture, track.on),
          local,
        );
  const closed: IPreparedLimbJoints = closePreparedLimb(
    props.body,
    track.limb,
    { position: parent.worldPosition, rotation: parent.worldRotation },
    {
      position: goal.position,
      rotation: goal.rotation,
      swivel: readPreparedScalar(track.swivel, props.seconds),
      twist: readPreparedScalar(track.twist, props.seconds),
    },
  );
  const share: number = weight(track, props.seconds);
  for (const joint of [closed.upper, closed.lower, closed.end])
    write(props, posture, share === 1 ? joint : blended(props.body, posture, joint, share));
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
 * Turn a chain toward its live input, from its root to its last bone.
 */
function aim(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  track: IAutoMovieMotionHumanPreparedAim,
): void {
  const target: IAutoMovieVector3 = props.inputs[track.input]!.transform.position;
  const share: number = weight(track, props.seconds);
  const last: AutoMovieHumanoidBone = track.bones[track.bones.length - 1]!;
  track.bones.forEach((bone: AutoMovieHumanoidBone, i: number): void => {
    const frames: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      placed(props.body, posture, new Set([bone, last]));
    const end: IAutoMovieResolvedBone = frames.get(last)!;
    const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target,
      end.worldPosition,
    );
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.slerp(
      AutoMovieEngineQuaternion.identity(),
      AutoMovieEngineKinematics.aimRotation(
        AutoMovieEngineQuaternion.rotateVector(end.worldRotation, track.axis),
        toward,
      ),
      share * track.weights[i]!,
    );
    // The bone's own rotation J turns to J W^-1 R W, so its world rotation W
    // becomes R W.
    const world: IAutoMovieQuaternion = frames.get(bone)!.worldRotation;
    const [flexion, abduction, twist] = anglesOf(posture, bone);
    const own: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      props.body.poseResolution.joint({ bone, flexion, abduction, twist }),
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(world),
        AutoMovieEngineQuaternion.multiply(rotation, world),
      ),
    );
    write(props, posture, clampPreparedJoint(props.body, bone, own));
  });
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
 * Write a joint's record into the posture, inside the ranges the motion's
 * limits narrow at the second.
 */
function write(
  props: IAutoMovieMotionHumanEvaluator.ISample,
  posture: IAutoMovieMotionHumanPosture,
  joint: IAutoMovieJointPose,
): void {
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
  posture.joints[joint.bone] = [
    held("flexion", joint.flexion),
    held("abduction", joint.abduction),
    held("twist", joint.twist),
  ];
}

/*
 * One bone's frame in the posture written so far.
 */
function frameOf(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  bone: AutoMovieHumanoidBone,
): IAutoMovieRigidTransform {
  const frame: IAutoMovieResolvedBone = placed(
    body,
    posture,
    new Set([bone]),
  ).get(bone)!;
  return { position: frame.worldPosition, rotation: frame.worldRotation };
}

/*
 * The frames of some bones in the posture written so far.
 */
function placed(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  bones: ReadonlySet<AutoMovieHumanoidBone>,
): ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> {
  const joints: IAutoMovieJointPose[] = [];
  for (const bone of Object.keys(posture.joints) as AutoMovieHumanoidBone[]) {
    const [flexion, abduction, twist] = posture.joints[bone]!;
    joints.push({ bone, flexion, abduction, twist });
  }
  const pose: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: AutoMovieEngineTransform.of(
      posture.root,
      humanPostureHeading(posture),
    ),
    joints,
  };
  return body.poseResolution.resolveMap(pose, undefined, bones);
}
