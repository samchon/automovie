import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_THIGHS } from "../../internal/body-kinematics/HUMAN_BONES_THIGHS";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";

/*
 * The two hip joints under a root: they depend only on the root, its rotation
 * and the pelvis joint, so a turned or listed pelvis counts and no other joint
 * needs posing.
 * Parameter body: The body.
 * Returns: The reader of each hip joint, world metres, from the root, world
 * metres, its world rotation, and the pelvis joint's clinical angles, degrees;
 * rest when absent.
 */
export function prepareHipJoints(
  body: IAutoMovieMotionHumanBody,
): (
  root: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  pelvis?: readonly [number, number, number],
) => Record<AutoMovieHumanSide, IAutoMovieVector3> {
  const skeleton: string = body.skeleton.id;
  const left: ReturnType<typeof prepareHipOf> = prepareHipOf("left");
  const right: ReturnType<typeof prepareHipOf> = prepareHipOf("right");
  const thighs: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    HUMAN_BONES_THIGHS,
  );
  return (
    root: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    pelvis?: readonly [number, number, number],
  ): Record<AutoMovieHumanSide, IAutoMovieVector3> => {
    const bones: IAutoMovieResolvedBones = thighs({
      skeleton,
      root: AutoMovieEngineTransform.of(root, rotation),
      joints:
        pelvis === undefined
          ? []
          : [
              {
                bone: "hips",
                flexion: pelvis[0],
                abduction: pelvis[1],
                twist: pelvis[2],
              },
            ],
    });
    return { left: left(bones), right: right(bones) };
  };
}

/*
 * One hip's origin.
 * Parameter side: The side.
 * Returns: The reader of the hip joint from posed bones.
 */
function prepareHipOf(
  side: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 {
  const thigh: "leftUpperLeg" | "rightUpperLeg" = `${side}UpperLeg`;
  const index: number = AutoMovieEngineBoneIndex[thigh];
  return (bones: IAutoMovieResolvedBones): IAutoMovieVector3 => {
    const hip: IAutoMovieResolvedBone | undefined = bones[index];
    if (hip === undefined)
      throw new Error(`The rig lacks ${thigh}, so it has no hip joint`);
    return hip.worldPosition;
  };
}
