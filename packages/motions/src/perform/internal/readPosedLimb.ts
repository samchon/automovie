import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "./IPreparedLimbGoal";
import { readPreparedLimb } from "./readPreparedLimb";

/*
 * The goal a displayed limb closes to, so it can be held where it stands.
 */
export function readPosedLimb(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  bones: ReadonlyMap<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  pose: IAutoMoviePose,
): IPreparedLimbGoal {
  const chain: IAutoMoviePlantChain = body.chains[limb]!.chain;
  const parent: IAutoMovieResolvedBone = bones.get(
    body.bones.get(chain.upper)!.parent!,
  )!;
  function joint(bone: AutoMovieHumanoidBone): IAutoMovieJointPose {
    return (
      pose.joints.find(
        (each: IAutoMovieJointPose): boolean => each.bone === bone,
      ) ?? { bone }
    );
  }
  return readPreparedLimb(
    body,
    limb,
    { position: parent.worldPosition, rotation: parent.worldRotation },
    {
      upper: joint(chain.upper),
      lower: joint(chain.lower),
      end: joint(chain.end),
    },
  );
}
