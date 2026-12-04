import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

import type { IHumanPoseBones } from "../../internal/body-kinematics/IHumanPoseBones";
import { HUMAN_WEAPON_ENDS } from "./HUMAN_WEAPON_ENDS";
import type { HumanWeaponTrajectory } from "./HumanWeaponTrajectory";
import type { IHumanWeaponBonesRead } from "./IHumanWeaponBonesRead";
import type { IHumanWeaponTableRead } from "./IHumanWeaponTableRead";
import { prepareHumanWeaponBones } from "./prepareHumanWeaponBones";
import { prepareHumanWeaponPosed } from "./prepareHumanWeaponPosed";

/*
 * A striking limb as the capsule weapons the performance's joint contact
 * resolution sweeps: the limb's joints read from the striking action's own free
 * trajectory, its posture fitted at the asked second, which is what the figure
 * shows until the performance commits a stop, so the resolution meets the limb
 * as it moves, wherever along it a body is first met. The performer's displayed
 * bones cannot serve: a performer reading their own body is read as they
 * entered the action (`IHumanActionContext.performer`), which left the capsules
 * on the entry's resting limb. A limb that narrows from one joint to the next
 * is a tapered capsule between the two girths, so a capsule never carries the
 * widest girth of its segment to the joint where the shown limb has narrowed.
 */

/*
 * A striking arm at a film second, fitted on its action's free trajectory: the
 * shoulder, the elbow, the wrist, and the fist's axis end one forearm radius
 * behind the knuckles, so a capsule of that radius from the wrist ends on the
 * knuckles.
 * Parameter body: The performer's body.
 * Parameter trajectory: The action's free trajectory.
 * Parameter side: The arm's side.
 * Parameter prepared: The arm's endpoint reader, where its plan prepared one.
 * Returns: The four axis ends, world metres, and the seeds their fits were
 * chosen at, at a film second.
 */
export function prepareHumanWeaponArm(
  body: IAutoMovieMotionHumanBody,
  trajectory: HumanWeaponTrajectory,
  side: AutoMovieHumanSide,
  prepared?: IHumanPoseBones,
): IHumanWeaponTableRead {
  const bones: ReturnType<typeof prepareHumanWeaponBones> =
    prepareHumanWeaponBones(
      body,
      trajectory,
      side === "left" ? HUMAN_WEAPON_ENDS.leftArm : HUMAN_WEAPON_ENDS.rightArm,
      undefined,
      prepared,
    );
  const posed: ReturnType<typeof prepareHumanWeaponPosed> =
    prepareHumanWeaponPosed(body, side);
  return (
    t: number,
    near?: IAutoMovieMotionHumanResolveHumanPosture.INear,
  ): ReturnType<IHumanWeaponTableRead> => {
    const read: IHumanWeaponBonesRead = bones(t, near);
    return { ends: posed(read.bones), seeds: read.seeds };
  };
}
