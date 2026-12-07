import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEvaluator,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { humanPostureHeadingAngles } from "../body-kinematics/humanPostureHeadingAngles";
import { GIMBAL } from "../body-kinematics/human-posture-heading-angles/GIMBAL";
import { prepareCarryPreparedFrame } from "./prepareCarryPreparedFrame";
import { prepareReadPreparedRotation } from "./prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "./prepareReadPreparedVector";
import { prepareReadPreparedWeight } from "./prepareReadPreparedWeight";
import type { Heading } from "./prepare-lay-prepared-root/Heading";

/**
 * Place the posture's root, or move and turn it about its own place.
 */
export function prepareLayPreparedRoot(
  track: IAutoMovieMotionHumanPreparedRoot,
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
  const adds: boolean = track.blend === "add";
  if (
    !adds &&
    track.source === undefined &&
    track.weight === undefined &&
    track.mask === undefined
  ) {
    if (track.rotation.degree === 0 && track.rotation.times.length <= 2) {
      const heading: Heading = humanPostureHeadingAngles(
        rotation(track.rotation.times[0]!),
      );
      const yaw: number = heading.yaw;
      const pitch: number = heading.pitch;
      const roll: number = heading.roll;
      return (t, _inputs, posture): IAutoMovieMotionHumanPosture => ({
        ...posture,
        root: position(t),
        yaw,
        pitch,
        roll,
      });
    }
    const degrees: number = 180 / Math.PI;
    return (t, _inputs, posture): IAutoMovieMotionHumanPosture => {
      const q: IAutoMovieQuaternion = rotation(t);
      const qx: number = q.x;
      const qy: number = q.y;
      const qz: number = q.z;
      const qw: number = q.w;
      const ftx: number = 2 * (qy - qz * 0);
      const fty: number = 2 * (qz * 0 - qx);
      const fx: number = 0 + qw * ftx + (qy * 0 - qz * fty);
      const fy: number = 0 + qw * fty + (qz * ftx - qx * 0);
      const fz: number = 1 + qw * 0 + (qx * fty - qy * ftx);
      const lty: number = 2 * (qz - qx * 0);
      const ltz: number = 2 * (qx * 0 - qy);
      const lx: number = 1 + qw * 0 + (qy * ltz - qz * lty);
      const ly: number = 0 + qw * lty + (qz * 0 - qx * ltz);
      const lz: number = 0 + qw * ltz + (qx * lty - qy * 0);
      const pitch: number =
        -Math.asin(Math.max(-1, Math.min(1, fy))) * degrees;
      if (Math.hypot(fx, fz) < GIMBAL)
        return {
          ...posture,
          root: position(t),
          yaw: Math.atan2(-lz, lx) * degrees,
          pitch,
          roll: 0,
        };
      const utx: number = 2 * (qy * 0 - qz);
      const utz: number = 2 * (qx - qy * 0);
      const uy: number = 1 + qw * 0 + (qz * utx - qx * utz);
      return {
        ...posture,
        root: position(t),
        yaw: Math.atan2(fx, fz) * degrees,
        pitch,
        roll: Math.atan2(ly, uy) * degrees,
      };
    };
  }
  const carry: ReturnType<typeof prepareCarryPreparedFrame> =
    prepareCarryPreparedFrame(track.source);
  const weight: (t: number) => number = prepareReadPreparedWeight(track);
  return (
    t: number,
    inputs: IAutoMovieMotionHumanEvaluator.ISample["inputs"],
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture => {
    const read: IAutoMovieRigidTransform = {
      position: position(t),
      rotation: rotation(t),
    };
    const beneath: IAutoMovieQuaternion | undefined = adds
      ? humanPostureHeading(posture)
      : undefined;
    const placed: IAutoMovieRigidTransform =
      beneath === undefined
        ? carry(inputs, read)
        : {
            position: AutoMovieEngineVector3.add(posture.root, read.position),
            rotation: AutoMovieEngineQuaternion.multiply(read.rotation, beneath),
          };
    const whole: number = weight(t);
    const heading: Heading = humanPostureHeadingAngles(
      whole === 1
        ? placed.rotation
        : AutoMovieEngineQuaternion.prepareSlerp(
            beneath ?? humanPostureHeading(posture),
            placed.rotation,
          )(whole),
    );
    return {
      ...posture,
      root:
        whole === 1
          ? placed.position
          : AutoMovieEngineVector3.prepareLerp(posture.root, placed.position)(
              whole,
            ),
      yaw: heading.yaw,
      pitch: heading.pitch,
      roll: heading.roll,
    };
  };
}
