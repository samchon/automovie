import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import type { IPlacedBoneOwn } from "./place-prepared-bones/IPlacedBoneOwn";

/**
 * Several bones' world frames in one posture whose limbs' joints are written.
 * Each ancestor's articulated turn is evaluated once per posture and shared by
 * every requested bone below it, so no other bone is placed.
 *
 * Ported from ozz-animation `744eb9d`, MIT,
 * `src/animation/runtime/local_to_model_job.cc` (`LocalToModelJob::Run`),
 * which visits each joint once per pose and reuses its parent's result. A
 * bone's local rotation is its rest times its articulation. Each frame then
 * composes its own ancestors from the bone to the root, in the order a single
 * bone's reader uses.
 */
export function preparePlacePreparedBones(
  body: IAutoMovieMotionHumanBody,
  bones: readonly AutoMovieHumanoidBone[],
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieRigidTransform[] {
  // Mark every bone any chain reaches, then give each marked bone the next
  // slot in skeleton order.
  const reached: boolean[] = body.bones.map((): boolean => false);
  for (const bone of bones)
    for (
      let next: AutoMovieHumanoidBone | null = bone;
      next !== null;
      next = body.bones[AutoMovieEngineBoneIndex[next]]!.parent
    )
      reached[AutoMovieEngineBoneIndex[next]] = true;
  const owns: IPlacedBoneOwn[] = [];
  const slots: number[] = [];
  body.bones.forEach(
    (entry: IAutoMovieBone | undefined, index: number): void => {
      if (reached[index] === true)
        slots[index] = owns.push({ bone: entry!.bone, rest: entry!.rest }) - 1;
    },
  );
  const chains: readonly (readonly number[])[] = bones.map(
    (bone: AutoMovieHumanoidBone): number[] => {
      const chain: number[] = [];
      for (
        let next: AutoMovieHumanoidBone | null = bone;
        next !== null;
        next = body.bones[AutoMovieEngineBoneIndex[next]]!.parent
      )
        chain.push(slots[AutoMovieEngineBoneIndex[next]]!);
      return chain;
    },
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieRigidTransform[] => {
    const turns: IAutoMovieQuaternion[] = owns.map(
      (own: IPlacedBoneOwn): IAutoMovieQuaternion =>
        AutoMovieEngineQuaternion.multiply(
          own.rest.rotation,
          body.poseResolution.joint({
            bone: own.bone,
            flexion: posture.joints[own.bone]?.[0] ?? 0,
            abduction: posture.joints[own.bone]?.[1] ?? 0,
            twist: posture.joints[own.bone]?.[2] ?? 0,
          }),
        ),
    );
    const heading: IAutoMovieQuaternion = humanPostureHeading(posture);
    return chains.map(
      (chain: readonly number[]): IAutoMovieRigidTransform => {
        const frame: IAutoMovieRigidTransform = {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        };
        for (const slot of chain) {
          const turn: IAutoMovieQuaternion = turns[slot]!;
          const { translation } = owns[slot]!.rest;
          frame.rotation = AutoMovieEngineQuaternion.multiply(
            turn,
            frame.rotation,
          );
          AutoMovieEngineQuaternion.rotateVectorInto(
            turn,
            frame.position,
            frame.position,
          );
          frame.position.x += translation.x;
          frame.position.y += translation.y;
          frame.position.z += translation.z;
        }
        frame.rotation = AutoMovieEngineQuaternion.multiply(
          heading,
          frame.rotation,
        );
        AutoMovieEngineQuaternion.rotateVectorInto(
          heading,
          frame.position,
          frame.position,
        );
        frame.position.x += posture.root.x;
        frame.position.y += posture.root.y;
        frame.position.z += posture.root.z;
        return frame;
      },
    );
  };
}
