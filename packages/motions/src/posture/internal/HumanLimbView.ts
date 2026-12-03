import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { readHumanBone } from "../../body/internal/readHumanBone";
import type { IHumanLimbView } from "./IHumanLimbView";
import type { IHumanPoseBones } from "./IHumanPoseBones";
import { preparePoseBones } from "./preparePoseBones";

/*
 * The records a limb's fit reads of a pose: those of its chain, of the bone its
 * goal rides, of the bones whose colliders an arm keeps clear of and of a leg's
 * toes, with every ancestor of each.
 * Parameter body: The performer's body.
 * Parameter limb: The limb.
 * Parameter seed: The bones whose last retained records the seed reader uses.
 * Returns: The reader, at the pose before the fit, its goal, attached or not,
 * and the arms already placed, whose colliders an arm's fit reads, of the
 * reduced pose and where its records lie in the whole one.
 */
export function prepareHumanLimbView(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  seed?: ISeedBones,
): (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  placed: readonly AutoMovieHumanSide[],
) => IHumanLimbView {
  const side: AutoMovieHumanSide =
    limb === "leftArm" || limb === "leftLeg" ? "left" : "right";
  const arm: boolean = limb === "leftArm" || limb === "rightArm";

  // The bones whose frames or records the fit reads, closed under the
  // rig's parents: the obstacles of the other arm where it is placed and
  // the limb's own bones are the body's (`IHumanBody.reads`); a goal on a
  // bone adds it and the parents the body's set does not already hold,
  // climbed until one it holds.
  const [alone, beside]: IAutoMovieMotionHumanBody["reads"][AutoMovieHumanLimb] =
    body.reads[limb];
  const own: readonly boolean[] = byBone(alone.bones);
  const both: readonly boolean[] = byBone(beside.bones);
  const upper: number =
    seed === undefined ? -1 : AutoMovieEngineBoneIndex[seed.upper];
  const lower: number =
    seed === undefined ? -1 : AutoMovieEngineBoneIndex[seed.lower];
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
    placed: readonly AutoMovieHumanSide[],
  ): IHumanLimbView => {
    const others: boolean =
      arm &&
      placed.some((other: AutoMovieHumanSide): boolean => other !== side);
    const kept: readonly boolean[] = others ? both : own;
    let additional: boolean[] | undefined;
    for (
      let bone: AutoMovieHumanoidBone | null | undefined = goal.on;
      bone !== null && bone !== undefined;
      bone = readHumanBone(body, bone)?.parent
    ) {
      const index: number = AutoMovieEngineBoneIndex[bone];
      if (kept[index] === true || additional?.[index] === true) break;
      additional ??= [];
      additional[index] = true;
    }
    const joints: IAutoMovieJointPose[] = [];
    const at: number[] = [];
    let upperAt: number = -1;
    let lowerAt: number = -1;
    pose.joints.forEach((joint: IAutoMovieJointPose, index: number): void => {
      const bone: number = AutoMovieEngineBoneIndex[joint.bone];
      if (kept[bone] !== true && additional?.[bone] !== true) return;
      if (bone === upper) upperAt = joints.length;
      if (bone === lower) lowerAt = joints.length;
      joints.push(joint);
      at.push(index);
    });
    return {
      pose: { ...pose, joints },
      at,
      ...(seed === undefined ? {} : { seed: [upperAt, lowerAt] as const }),
    };
  };
}

function byBone(bones: readonly AutoMovieHumanoidBone[]): boolean[] {
  const out: boolean[] = [];
  for (const bone of bones) out[AutoMovieEngineBoneIndex[bone]] = true;
  return out;
}

interface ISeedBones {
  upper: AutoMovieHumanoidBone;
  lower: AutoMovieHumanoidBone;
}

/*
 * Admit a whole pose in order.
 * Parameter body: The performer's body.
 * Returns: The admission of a whole pose.
 * What forward kinematics throws for the first malformed
 * record or root.
 */
export function prepareAdmitHumanLimbPose(
  body: IAutoMovieMotionHumanBody,
): (pose: IAutoMoviePose) => void {
  const admit: IHumanPoseBones = preparePoseBones(body, NONE);
  return (pose: IAutoMoviePose): void => {
    admit(pose);
  };
}

/*
 * A fit's result written back into the whole pose.
 *
 * The fit returns its source's joints with the records it solved: the chain's
 * old records dropped and the solved ones appended, and the toes' record
 * replaced where it stood. The same is done to the whole pose: a record the
 * fit kept stays the caller's own object in its place, a dropped one leaves,
 * a replaced one is replaced in its place and the appended ones are appended,
 * so the whole pose's joints are in the order the fit would have given them
 * had it been run on every joint.
 * Parameter replaced: The bone whose records the fit replaces where they stand
 * rather than appending, in the fit's naming; null when it has none.
 * Parameter back: Takes a record the fit made back to the whole pose's naming.
 * Returns: The reader, at the whole pose before the fit, its reduced pose
 * (`prepareHumanLimbView`), the joints the fit was run on (the reduced pose's
 * own, or their images record for record) and the joints the fit returned, of
 * the whole pose with the fit's records; the whole pose itself when the fit
 * returned its source's joints.
 */
export function prepareMergeHumanLimbView(
  replaced: AutoMovieHumanoidBone | null,
  back: (joint: IAutoMovieJointPose) => IAutoMovieJointPose,
): (
  full: IAutoMoviePose,
  view: IHumanLimbView,
  source: readonly IAutoMovieJointPose[],
  result: readonly IAutoMovieJointPose[],
) => IAutoMoviePose {
  return (
    full: IAutoMoviePose,
    view: IHumanLimbView,
    source: readonly IAutoMovieJointPose[],
    result: readonly IAutoMovieJointPose[],
  ): IAutoMoviePose => {
  if (result === source) return full;

  // The whole pose's records in order: one outside the reduced pose stays,
  // one inside it stays, is replaced or leaves as the fit decided. The fit
  // returns the records it kept and the one it replaced in the source's own
  // order, then the records it appended, so the result is read once, in step
  // with the source: the record it stands at is the source's own (kept), the
  // replaced bone's new one (replaced) or another's (the source's record left).
  const joints: IAutoMovieJointPose[] = [];
  let next: number = 0;
  let there: number = 0;
  full.joints.forEach((joint: IAutoMovieJointPose, index: number): void => {
    if (view.at[next] !== index) {
      joints.push(joint);
      return;
    }
    const mine: IAutoMovieJointPose = source[next++]!;
    const fitted: IAutoMovieJointPose | undefined = result[there];
    if (fitted === mine) {
      joints.push(joint);
      ++there;
    } else if (
      mine.bone === replaced &&
      fitted !== undefined &&
      fitted.bone === replaced
    ) {
      joints.push(back(fitted));
      ++there;
    }
  });
  for (; there < result.length; ++there) {
    const appended: IAutoMovieJointPose = result[there]!;
    if (appended.bone !== replaced) joints.push(back(appended));
  }
  return { ...full, joints };
  };
}

/*
 * No bone demanded: forward kinematics then admits every record and composes no
 * frame.
 */
const NONE: readonly AutoMovieHumanoidBone[] = [];
