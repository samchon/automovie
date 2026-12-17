import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareSelectHumanPostureGoals } from "../../body-kinematics/prepareSelectHumanPostureGoals";
import { guardLimbData } from "../../motion-compiler/contact/guardLimbData";

const FIELDS: ReadonlySet<string> = new Set([
  "point",
  "bend",
  "rotation",
  "contact",
  "planted",
]);

/**
 * The independent legs' two input views, including the root and all ancestors.
 * Only ordinary world plants qualify. The full solver handles whole-body turns,
 * attached goals, getters and any fit whose admission observes other limbs.
 */
export function prepareRideFootKey(
  body: IAutoMovieMotionHumanBody,
  requested: readonly AutoMovieHumanoidBone[],
): (
  assembled: IAutoMovieMotionHumanPosture.IAssembled,
  time: number,
) => Float64Array | undefined {
  const select: ReturnType<typeof prepareSelectHumanPostureGoals> = prepareSelectHumanPostureGoals(
    body,
    requested,
  );
  const bones: Set<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>([
    ...body.reads.leftLeg[0].bones,
    ...body.reads.rightLeg[0].bones,
  ]);
  if (!requested.every((bone) => bones.has(bone))) return () => undefined;
  return (
    { posture, pose }: IAutoMovieMotionHumanPosture.IAssembled,
    time: number,
  ): Float64Array | undefined => {
    if (guardLimbData(posture) === undefined || posture.rotation !== undefined ||
        posture.digits !== undefined || posture.compression !== undefined ||
        pose.root === null || pose.root === undefined) return undefined;
    const selected: IAutoMovieMotionHumanPosture["limbs"] = select(posture);
    if (selected === posture.limbs || selected.leftLeg === undefined ||
        selected.rightLeg === undefined) return undefined;
    const input: number[] = [time];
    vector(pose.root.translation);
    vector(pose.root.rotation);
    input.push(pose.root.rotation.w);
    for (const joint of pose.joints) {
      if (!bones.has(joint.bone)) continue;
      if (
        joint.flexion === null ||
        joint.abduction === null ||
        joint.twist === null
      )
        return undefined;
      input.push(joint.flexion, joint.abduction, joint.twist);
    }
    if (!plant(selected.leftLeg) || !plant(selected.rightLeg) ||
        !input.every(Number.isFinite)) return undefined;
    return new Float64Array(input);

    function vector(point: IAutoMovieVector3): void {
      input.push(point.x, point.y, point.z);
    }
    function plant(goal: IAutoMovieHumanLimbGoal): boolean {
      if (goal.planted !== true || !goal.point || !goal.bend || !goal.contact || !goal.rotation ||
          !Object.getOwnPropertyNames(goal).every((key) => FIELDS.has(key))) return false;
      vector(goal.point);
      vector(goal.bend);
      vector(goal.contact);
      vector(goal.rotation);
      input.push(goal.rotation.w);
      return true;
    }
  };
}
