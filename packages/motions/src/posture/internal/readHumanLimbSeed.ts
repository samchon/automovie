import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { mirrorHumanLimb } from "./mirrorHumanLimb";
import { mirrorHumanPose } from "./mirrorHumanPose";
import { HumanLimbView } from "./HumanLimbView";
import { humanLimbChain } from "./humanLimbChain";
import { humanLimbRequest } from "./humanLimbRequest";
import { poseBones } from "./poseBones";
import { admitHumanLimbPose } from "./HumanLimbView";
import type { IHumanLimbView } from "./IHumanLimbView";

/*
 * The swivel and branch of a posed limb.
 * Parameter body: The performer's body.
 * Parameter pose: The posed body.
 * Parameter limb: The limb.
 * Returns: Its seed in the fit's frame (a left limb's in its mirror image);
 * null for a chain that is not hinged or is degenerate, or an end joint the
 * rig lacks.
 */
export function readHumanLimbSeed(
  body: IAutoMovieMotionHumanBody,
  pose: IAutoMoviePose,
  limb: AutoMovieHumanLimb,
): IAutoMovieSwivelSeed | null {
  // Read on the records the chain's frames depend on (`HumanLimbView`), a
  // left limb's in their mirror image; the whole pose is admitted first.
  admitHumanLimbPose(body, pose);
  const view: IHumanLimbView = HumanLimbView(
    body,
    pose,
    limb,
    NOWHERE,
    [],
  );
  const left: boolean = limb.startsWith("left");
  const image: IAutoMoviePose = left
    ? mirrorHumanPose(view.pose)
    : view.pose;
  const side: AutoMovieHumanLimb = left ? mirrorHumanLimb(limb) : limb;
  const chain: IAutoMoviePlantChain = humanLimbChain(side);
  const end: IAutoMovieResolvedBone | undefined = poseBones(
    body,
    image,
    [chain.effector],
  )[AutoMovieEngineBoneIndex[chain.effector]];
  if (end === undefined) return null;
  function joint(bone: AutoMovieHumanoidBone): IAutoMovieJointPose {
    let found: IAutoMovieJointPose = {
      bone,
      flexion: 0,
      abduction: 0,
      twist: 0,
    };
    for (const j of image.joints) if (j.bone === bone) found = j;
    return found;
  }
  return AutoMovieEngineMotionKinematics.readHingedChainSeed(
    humanLimbRequest(body, image, side, {
      point: end.worldPosition,
      bend: end.worldPosition,
    }),
    joint(chain.upper),
    joint(chain.lower),
  );
}

/*
 * A goal that rides no bone, for a reading that has none: only its absent
 * attachment is read.
 */
const NOWHERE: IAutoMovieHumanLimbGoal = {
  point: { x: 0, y: 0, z: 0 },
  bend: { x: 0, y: 0, z: 0 },
};
