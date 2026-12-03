import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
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
 * Returns: The reader of the assembly, with clinical zero for any joint left
 * unset by both the posture and the base.
 */
export function prepareAssembleHumanPosture(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  base?: IAutoMoviePose,
) => IAutoMovieMotionHumanPosture.IAssembled {
  return prepareAssembleSelectedHumanPosture(body, body.skeleton.bones);
}

/* Assemble the root, turned goals and only the joints a track writes. */
export function prepareAssembleSelectedHumanPosture(
  body: IAutoMovieMotionHumanBody,
  selected: readonly IAutoMovieBone[],
): (posture: IAutoMovieMotionHumanPosture, base?: IAutoMoviePose) => ISelected {
  const projection: IAutoMovieClampPose.IPrepared = body.projection;
  const skeleton: string = body.skeleton.id;
  const bones: readonly IDirect[] = selected.map(
    ({ bone }: IAutoMovieBone): IDirect => ({
      bone,
      index: AutoMovieEngineBoneIndex[bone],
    }),
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    base?: IAutoMoviePose,
  ): ISelected => {
  const kept: (IAutoMovieJointPose | undefined)[] = [];
  for (const joint of base?.joints ?? [])
    kept[AutoMovieEngineBoneIndex[joint.bone]] = joint;

  // The turn first, so a goal the turn refuses is refused before any clamp.
  const turned: IAutoMovieMotionHumanTurnHumanPosture.ITurned =
    turnHumanPosture(posture);
  const root: NonNullable<IAutoMoviePose["root"]> = AutoMovieEngineTransform.of(
    { ...turned.position },
    turned.rotation,
  );

  // A direct joint's clamped record is made from its three angles; a base
  // record and a joint left at zero go through the record clamp.
  const joints: IAutoMovieJointPose[] = bones.map(
    ({ bone, index }: IDirect): IAutoMovieJointPose => {
      const set: readonly [number, number, number] | undefined =
        posture.joints[bone];
      return set === undefined
        ? projection.joints(
            kept[index] ?? { bone, flexion: 0, abduction: 0, twist: 0 },
          )
        : projection.values(bone, set[0], set[1], set[2]);
    },
  );
  return {
    posture,
    pose: { skeleton, root, joints },
    limbs: turned.limbs,
    ...(base === undefined ? {} : { base }),
  };
  };
}

interface ISelected extends Omit<IAutoMovieMotionHumanPosture.IAssembled, "pose"> {
  /* The root and clamped direct joints of the selected bones. */
  pose: IAutoMoviePose;
}

/*
 * A bone of the body and its index.
 */
interface IDirect {
  bone: IAutoMovieBone["bone"];
  index: number;
}
