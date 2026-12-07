import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_THIGHS } from "../../body-kinematics/HUMAN_BONES_THIGHS";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareHipOf } from "./prepareHipJoints-operations/prepareHipOf";

/**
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
