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

import { motionHumanChannel } from "../compose/internal/motionHumanChannel";
import { blendHumanJoint } from "../posture/internal/blendHumanJoint";
import { humanPostureHeading } from "../posture/internal/humanPostureHeading";
import type { IPreparedLimbJoints } from "./internal/IPreparedLimbJoints";
import { clampPreparedJoint } from "./internal/clampPreparedJoint";
import { closePreparedLimb } from "./internal/closePreparedLimb";
import {
  readPreparedRotation,
  readPreparedScalar,
  readPreparedVector,
} from "./internal/readPreparedCurve";
import { humanPostureHeadingAngles } from "../posture/internal/humanPostureHeading";

/**
 * Reads prepared motions. It is the one place a motion is evaluated, so no
 * command and no template holds code that runs while a motion plays.
 */
export namespace AutoMovieMotionHumanEvaluator {
  /**
   * Read a prepared motion's posture at one second.
   *
   * Call it once per subject and second and hand the posture to every reader.
   * The posture depends on the motion, the second and the live inputs alone, so
   * reads in any order are equal.
   *
   * The tracks are evaluated in the motion's order, each over those before it:
   *
   * - A root track places the body.
   * - A joint track writes its angles, or adds them.
   * - An aim track turns its chain toward its input, from its root to its last
   *   bone, each bone by its weight of the turn that remains.
   * - A limb track closes its limb on its wrist's or ankle's frame, by the law of
   *   cosines at its swivel and twist.
   * - A prop track writes no joint, so this read passes over it.
   *
   * A track writes from its `from` to its `to`, both included. A track whose
   * weight is below 1 blends from what lies beneath, a ball joint along its
   * rotations. Angles that a blend, a sum, an aim or a limb produces are clamped
   * into the body's range. The posture's `limbs` is empty, since every limb's
   * joints are written.
   *
   * Nothing is solved, fitted or searched, and nothing is kept between reads.
   *
   * Follows ozz-animation `744eb9d`, MIT: `src/animation/runtime/sampling_job.cc`
   * samples the tracks, `local_to_model_job.cc` places the bones once below them,
   * `ik_two_bone_job.cc` closes the limbs and `ik_aim_job.cc` aims a chain, in
   * the order of `samples/look_at/sample_look_at.cc`.
   *
   * Skill and seed change nothing here: preparation read them.
   *
   * @param props The motion, the body, the second and the live inputs' frames.
   * @returns The posture on the channels read; the others are not valid.
   */
  export function sample(
    props: IAutoMovieMotionHumanEvaluator.ISample,
  ): IAutoMovieMotionHumanPosture {
    const posture: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    };
    // The frames the limbs hang from, placed once below every limb: no track
    // after the first limb's moves a bone above a limb.
    let parents: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone> | undefined;
    for (const track of props.motion.tracks) {
      if (props.seconds < track.from || props.seconds > track.to) continue;
      if (props.channels !== undefined && !reads(props.channels, track))
        continue;
      switch (track.type) {
        case "root":
          place(props, posture, track);
          break;
        case "joint":
          turn(props, posture, track);
          break;
        case "aim":
          aim(props, posture, track);
          break;
        case "limb":
          parents ??= placed(props.body, posture, PARENTS);
          close(props, posture, parents, track);
          break;
        case "prop":
          break;
      }
    }
    return posture;
  }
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
    posture.joints[track.bone] = [read.x, read.y, read.z];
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
  const goal: IAutoMovieRigidTransform = carried(props, track.input, {
    position: readPreparedVector(track.position, props.seconds),
    rotation: readPreparedRotation(track.rotation, props.seconds),
  });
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
    write(posture, share === 1 ? joint : blended(props.body, posture, joint, share));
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
    write(posture, clampPreparedJoint(props.body, bone, own));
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
 * Write a joint's record into the posture.
 */
function write(
  posture: IAutoMovieMotionHumanPosture,
  joint: IAutoMovieJointPose,
): void {
  posture.joints[joint.bone] = [
    joint.flexion ?? 0,
    joint.abduction ?? 0,
    joint.twist ?? 0,
  ];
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
