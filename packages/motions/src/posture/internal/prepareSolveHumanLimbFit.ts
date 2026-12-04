import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanLimbFitFrame,
  IAutoMoviePose,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmMirror } from "./HumanArmMirror";
import { HumanLimbFitFrame } from "../../internal/limb-chain-placement/HumanLimbFitFrame";
import { HumanLimbVanishedRefusal } from "../../internal/limb-chain-placement/HumanLimbVanishedRefusal";
import type { IHumanLimbView } from "../../internal/limb-chain-placement/IHumanLimbView";
import type { ISolveHumanLimbFitProps } from "../../internal/limb-chain-placement/ISolveHumanLimbFitProps";
import { frameHumanLimbGoal } from "../../internal/limb-chain-placement/frameHumanLimbGoal";
import { frameHumanLimbPoint } from "../../internal/limb-chain-placement/frameHumanLimbPoint";
import { frameHumanLimbPose } from "../../internal/limb-chain-placement/frameHumanLimbPose";
import { mirrorHumanJoint } from "./mirrorHumanJoint";
import { mirrorHumanLimb } from "../../internal/bone-symmetry/mirrorHumanLimb";
import { mirrorHumanLimbGoal } from "./mirrorHumanLimbGoal";
import { mirrorHumanPose } from "./mirrorHumanPose";
import { mirrorHumanSide } from "../../internal/bone-symmetry/mirrorHumanSide";
import { prepareAdmitHumanLimbPose } from "../../internal/body-kinematics/prepareAdmitHumanLimbPose";
import { prepareHumanLimbView } from "../../internal/limb-chain-placement/prepareHumanLimbView";
import { prepareMergeHumanLimbView } from "../../internal/limb-chain-placement/prepareMergeHumanLimbView";
import { prepareSolveHumanLimbChain } from "../../internal/limb-chain-placement/prepareSolveHumanLimbChain";

/*
 * Solve one limb fit directly, every time, with no memory of earlier fits.
 *
 * The fit runs on the records it reads and no others (`prepareHumanLimbView`): its
 * chain's, its attachment's and its colliders' bones with their ancestors,
 * which place every bone it reads where the whole pose does. A left limb is
 * solved as the right limb in the mirror image of that reduced pose and its
 * world and mirrored back, so the two sides are mirror images to the bit. The
 * solve runs in the root-position frame (`HumanLimbFitFrame`): the pose root,
 * goal point and bend and the other arm's wrist are moved by minus the root's
 * position and turned by minus its heading, so one body doing the same thing in
 * another place solves the same numbers. The solved records are written back
 * into the whole pose (`prepareMergeHumanLimbView`), whose other records and root
 * stay the caller's own objects. The whole pose is admitted first
 * unless the caller already admitted it (`prepareAdmitHumanLimbPose`).
 * Parameter props: The fit's fixed inputs; its frame chooses the root-position
 * frame or the world frame the pose is given in.
 * Returns: The reader of the pose with the limb fitted, the seed that continues
 * it and its value; records the fit leaves unchanged are shared with the input
 * pose, which callers treat as immutable.
 */
export function prepareSolveHumanLimbFit({
  body,
  limb,
  policy,
  frame,
}: Pick<ISolveHumanLimbFitProps, Fixed>): (
  props: Omit<ISolveHumanLimbFitProps, Fixed>,
) => IAutoMovieSeededChainFit {
  // A left limb is solved as the right limb in the mirror image of its
  // world, so the two sides are mirror images to the bit.
  const left: boolean = limb === "leftArm" || limb === "leftLeg";
  const chain: AutoMovieHumanLimb = left ? mirrorHumanLimb(limb) : limb;
  const solve = prepareSolveHumanLimbChain(body, chain, policy);

  // The solved records go back into the whole pose, a left limb's renamed
  // to its own side; a leg's toes are replaced where they stand.
  const toes: AutoMovieHumanoidBone | null =
    chain === "leftLeg"
      ? "leftToes"
      : chain === "rightLeg"
        ? "rightToes"
        : null;
  const back: (joint: IAutoMovieJointPose) => IAutoMovieJointPose = left
    ? mirrorHumanJoint
    : (joint: IAutoMovieJointPose): IAutoMovieJointPose => joint;
  const admit: ReturnType<typeof prepareAdmitHumanLimbPose> =
    prepareAdmitHumanLimbPose(body);
  const read: ReturnType<typeof prepareHumanLimbView> = prepareHumanLimbView(
    body,
    limb,
  );
  const merge: ReturnType<typeof prepareMergeHumanLimbView> =
    prepareMergeHumanLimbView(toes, back);
  return ({
    pose,
    goal,
    placed,
    rival,
    near,
    admitted = false,
    incumbent,
  }: Omit<ISolveHumanLimbFitProps, Fixed>): IAutoMovieSeededChainFit => {
    if (!admitted) admit(pose);
    const view: IHumanLimbView = read(pose, goal, placed);

    // The image is read through a fresh reader of its own, so neither the
    // pose's rows nor its image's are recomputed for the other's sake.
    const image: IAutoMoviePose = left ? mirrorHumanPose(view.pose) : view.pose;
    const asked: IAutoMovieHumanLimbGoal = left
      ? mirrorHumanLimbGoal(goal)
      : goal;
    const others: readonly AutoMovieHumanSide[] = left
      ? placed.map(mirrorHumanSide)
      : placed;
    const coming: IAutoMovieVector3 | undefined =
      left && rival !== undefined ? HumanArmMirror.flip(rival) : rival;

    // Solved in the root-position frame; the merge keeps the caller's root.
    const framed: IAutoMovieMotionHumanLimbFitFrame.IFrame | null =
      frame === "root" ? HumanLimbFitFrame(image, asked) : null;
    const own: IAutoMoviePose =
      framed === null ? image : frameHumanLimbPose(framed, image);
    const aim: IAutoMovieHumanLimbGoal =
      framed === null ? asked : frameHumanLimbGoal(framed, asked);
    const away: IAutoMovieVector3 | undefined =
      framed === null || coming === undefined
        ? coming
        : frameHumanLimbPoint(framed, coming);
    let out: IAutoMovieSeededChainFit;
    try {
      out = solve(
        own,
        aim,
        others,
        away,
        near,
        // A held seed starts a swept fit's bounded search; a continued fit has
        // its own seed.
        near === undefined ? incumbent : undefined,
      );
    } catch (error) {
      throw left ? HumanLimbVanishedRefusal.reflected(error) : error;
    }
    const merged: IAutoMoviePose = merge(
      pose,
      view,
      image.joints,
      out.pose.joints,
    );
    return merged === out.pose ? out : { ...out, pose: merged };
  };
}

type Fixed = "body" | "limb" | "policy" | "frame";
