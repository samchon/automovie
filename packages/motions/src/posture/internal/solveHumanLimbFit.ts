import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanLimbFitFrame,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
  IAutoMovieSeededChainFit,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmMirror } from "./HumanArmMirror";
import { HumanLimbFitFrame } from "./HumanLimbFitFrame";
import { mirrorHumanJoint } from "./mirrorHumanJoint";
import { mirrorHumanLimb } from "./mirrorHumanLimb";
import { mirrorHumanLimbGoal } from "./mirrorHumanLimbGoal";
import { mirrorHumanPose } from "./mirrorHumanPose";
import { mirrorHumanSide } from "./mirrorHumanSide";
import { HumanLimbVanishedRefusal } from "./HumanLimbVanishedRefusal";
import { HumanLimbView } from "./HumanLimbView";
import type { ISolveHumanLimbFitProps } from "./ISolveHumanLimbFitProps";
import { solveHumanLimbChain } from "./solveHumanLimbChain";
import { admitHumanLimbPose } from "./HumanLimbView";
import type { IHumanLimbView } from "./IHumanLimbView";
import { frameHumanLimbPose } from "./HumanLimbFitFrame";
import { frameHumanLimbGoal } from "./HumanLimbFitFrame";
import { frameHumanLimbPoint } from "./HumanLimbFitFrame";
import { mergeHumanLimbView } from "./HumanLimbView";

/*
 * Solve one limb fit directly, every time, with no memory of earlier fits.
 *
 * The fit runs on the records it reads and no others (`HumanLimbView.of`): its
 * chain's, its attachment's and its colliders' bones with their ancestors,
 * which place every bone it reads where the whole pose does. A left limb is
 * solved as the right limb in the mirror image of that reduced pose and its
 * world and mirrored back, so the two sides are mirror images to the bit. The
 * solve runs in the root-position frame (`HumanLimbFitFrame`): the pose root,
 * goal point and bend and the other arm's wrist are moved by minus the root's
 * position and turned by minus its heading, so one body doing the same thing in
 * another place solves the same numbers. The solved records are written back
 * into the whole pose (`HumanLimbView.merged`), whose other records and root
 * stay the caller's own objects. The whole pose is admitted first
 * unless the caller already admitted it (`HumanLimbView.admitted`).
 * Parameter props: The fit's inputs; its frame chooses the root-position frame or
 * the world frame the pose is given in.
 * Returns: The pose with the limb fitted, the seed that continues it and its
 * value; records the fit leaves unchanged are shared with the input pose,
 * which callers treat as immutable.
 */
export function solveHumanLimbFit(
  props: ISolveHumanLimbFitProps,
): IAutoMovieSeededChainFit {
  const {
    body,
    pose,
    limb,
    goal,
    placed,
    rival,
    near,
    resolution,
    policy,
    frame,
    admitted = false,
    incumbent,
  } = props;
  if (!admitted) admitHumanLimbPose(body, pose);
  const view: IHumanLimbView = HumanLimbView(
    body,
    pose,
    limb,
    goal,
    placed,
  );

  // A left limb is solved as the right limb in the mirror image of its
  // world, so the two sides are mirror images to the bit. The image is read
  // through a fresh reader of its own, so
  // neither the pose's rows nor its image's are recomputed for the other's
  // sake.
  const left: boolean = limb.startsWith("left");
  const image: IAutoMoviePose = left
    ? mirrorHumanPose(view.pose)
    : view.pose;
  const chain: AutoMovieHumanLimb = left ? mirrorHumanLimb(limb) : limb;
  const asked: IAutoMovieHumanLimbGoal = left
    ? mirrorHumanLimbGoal(goal)
    : goal;
  const others: readonly AutoMovieHumanSide[] = left
    ? placed.map(mirrorHumanSide)
    : placed;
  const coming: IAutoMovieVector3 | undefined =
    left && rival !== undefined ? HumanArmMirror.flip(rival) : rival;
  const reader: IAutoMoviePoseResolution.ISource | undefined =
    !left || resolution === undefined
      ? resolution
      : AutoMovieEngineKinematics.preparePoseResolution();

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
    out = solveHumanLimbChain(
      body,
      own,
      chain,
      aim,
      others,
      away,
      near,
      reader,
      policy,
      // A held seed starts a swept fit's bounded search; a continued fit has
      // its own seed.
      near === undefined ? incumbent : undefined,
    );
  } catch (error) {
    throw left ? HumanLimbVanishedRefusal.reflected(error) : error;
  }

  // The solved records go back into the whole pose, a left limb's renamed
  // to its own side; a leg's toes are replaced where they stand.
  const toes: AutoMovieHumanoidBone | null = chain.endsWith("Leg")
    ? `${chain.startsWith("left") ? "left" : "right"}Toes`
    : null;
  const merged: IAutoMoviePose = mergeHumanLimbView(
    pose,
    view,
    image.joints,
    out.pose.joints,
    toes,
    left
      ? mirrorHumanJoint
      : (joint: IAutoMovieJointPose): IAutoMovieJointPose => joint,
  );
  return merged === out.pose ? out : { ...out, pose: merged };
}
