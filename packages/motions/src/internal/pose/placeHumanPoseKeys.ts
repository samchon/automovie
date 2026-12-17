import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../body-kinematics/humanPostureHeadingAngles";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";

/**
 * State each key in the world: its root raised by its lift, then its root,
 * attitude and velocities carried from the keys' frame, read at the key's own
 * second for a live frame.
 *
 * In the `entry` frame a joint the key leaves out keeps its entered angle.
 * A frame composes its rotation before the key's heading and tips and adds
 * its origin to the turned root, as Godot composes a local transform by its
 * parent (`8bcb7986`, `core/math/transform_3d.cpp`).
 *
 * @param context The action's context, whose entry and frames are read.
 * @param props The keys and the frame they are stated in.
 * @param times Each key's second.
 * @returns The keys in the world, or the frame's findings at a key.
 */
export function placeHumanPoseKeys<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanPose.IKeys<Instant>, "keys" | "frame">,
  times: readonly number[],
): IAutoMovieResult<IAutoMovieMotionHumanPose.IKey<Instant>[], IAutoMovieMotionError, null> {
  const frame: IAutoMovieMotionHumanPose.IKeys<Instant>["frame"] = props.frame ?? "world";
  const stature: number = context.body.measure.stature;
  const entry: IAutoMovieMotionHumanPosture | undefined =
    frame === "entry" ? context.entry.posture : undefined;
  const live: ReturnType<ReturnType<typeof prepareHumanFrame>>["at"] | undefined =
    typeof frame === "object" ? prepareHumanFrame(context, frame)().at : undefined;
  const placed: IAutoMovieMotionHumanPose.IKey<Instant>[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  for (const [k, key] of props.keys.entries()) {
    const lifted: IAutoMovieVector3 = {
      ...key.posture.root,
      y: key.posture.root.y + (key.lift ?? 0) * stature,
    };
    let parent: IAutoMovieRigidTransform | undefined;
    if (entry !== undefined)
      parent = { position: entry.root, rotation: humanPostureHeading(entry) };
    else if (live !== undefined) {
      const read: ReturnType<typeof live> = live(times[k]!);
      if (!read.success) return read;
      warnings.push(...(read.warnings ?? []));
      parent = read.value;
    }
    if (parent === undefined) {
      placed.push(
        key.lift === undefined ? key : { ...key, posture: { ...key.posture, root: lifted } },
      );
      continue;
    }
    const rotation: IAutoMovieRigidTransform["rotation"] = parent.rotation;
    const turn: (v: IAutoMovieVector3) => IAutoMovieVector3 = (
      v: IAutoMovieVector3,
    ): IAutoMovieVector3 => AutoMovieCoreQuaternion.rotateVector(rotation, v);
    const posture: IAutoMovieMotionHumanPosture = {
      ...key.posture,
      root: AutoMovieCoreVector3.add(parent.position, turn(lifted)),
      // A whole-body turn about a point of the frame is the same turn about
      // that point in the world, conjugated by the frame's rotation.
      ...(key.posture.rotation === undefined
        ? {}
        : {
            rotation: {
              ...key.posture.rotation,
              about: AutoMovieCoreVector3.add(
                parent.position,
                turn(key.posture.rotation.about),
              ),
              turn: AutoMovieCoreQuaternion.normalize(
                AutoMovieCoreQuaternion.multiply(
                  AutoMovieCoreQuaternion.multiply(rotation, key.posture.rotation.turn),
                  AutoMovieCoreQuaternion.inverse(rotation),
                ),
              ),
            },
          }),
      ...(key.lying === undefined
        ? humanPostureHeadingAngles(
            AutoMovieCoreQuaternion.multiply(
              rotation,
              humanPostureHeading(key.posture),
            ),
          )
        : {}),
      joints: entry === undefined
        ? key.posture.joints
        : { ...entry.joints, ...key.posture.joints },
    };
    placed.push({
      ...key,
      posture,
      ...(key.lying === undefined
        ? {}
        : {
            lying: {
              ...key.lying,
              yaw: key.lying.yaw + humanPostureHeadingAngles(rotation).yaw,
            },
          }),
      ...(key.velocity === undefined ? {} : { velocity: turn(key.velocity) }),
      ...(key.after === undefined ? {} : { after: turn(key.after) }),
    });
  }
  return {
    success: true,
    value: placed,
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}
