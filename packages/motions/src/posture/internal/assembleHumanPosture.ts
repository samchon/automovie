import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieClampPose,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTurnHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { turnHumanPosture } from "./turnHumanPosture";

/*
 * Assemble and clamp a posture's direct canonical joints before limb fitting.
 * Last base records supply unset joints, and clinical zero supplies the rest.
 * Root, heading, direct joints and their range projection do not depend on the
 * limb goals, so one assembly serves every fit of the same direct posture.
 * Parameter body: The performer's body.
 * Parameter posture: The posture.
 * Parameter base: A pose whose joints replace clinical zero for unset bones.
 * Returns: The assembly.
 */
export function assembleHumanPosture(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  base?: IAutoMoviePose,
): IAutoMovieMotionHumanPosture.IAssembled {
  const kept: readonly (IAutoMovieJointPose | undefined)[] = new Map(
    (base?.joints ?? []).map(
      (
        joint: IAutoMovieJointPose,
      ): [AutoMovieHumanoidBone, IAutoMovieJointPose] => [joint.bone, joint],
    ),
  );
  const projection: IAutoMovieClampPose.IPrepared = body.projection;

  // The turn first, so a goal the turn refuses is refused before any clamp.
  const turned: IAutoMovieMotionHumanTurnHumanPosture.ITurned =
    turnHumanPosture(posture);
  const root: NonNullable<IAutoMoviePose["root"]> =
    AutoMovieEngineTransform.of({ ...turned.position }, turned.rotation);

  // A direct joint's clamped record is made from its three angles; a base
  // record and a joint left at zero go through the record clamp.
  const joints: IAutoMovieJointPose[] = body.skeleton.bones.map(
    (bone: IAutoMovieBone): IAutoMovieJointPose => {
      const set: readonly [number, number, number] | undefined =
        posture.joints[bone.bone];
      return set === undefined
        ? projection.joints(
            kept[AutoMovieEngineBoneIndex[bone.bone]] ?? {
              bone: bone.bone,
              flexion: 0,
              abduction: 0,
              twist: 0,
            },
          )
        : projection.values(bone.bone, set[0], set[1], set[2]);
    },
  );
  return {
    posture,
    pose: { skeleton: body.skeleton.id, root, joints },
    limbs: turned.limbs,
    ...(base === undefined ? {} : { base }),
  };
}
