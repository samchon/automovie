import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMoviePose,
} from "@automovie/interface";
import type { IHumanSwungLegJoints } from "./IHumanSwungLegJoints";
import type { IHumanSwungLegLegBone } from "./IHumanSwungLegLegBone";
import { HUMAN_SWUNG_LEG_LEG_AT } from "./HUMAN_SWUNG_LEG_LEG_AT";

/**
 * Read the leg's fitted joints in the clinical angle order of the keys.
 */
export function humanSwungLegAngles(side: AutoMovieHumanSide, pose: IAutoMoviePose): IHumanSwungLegJoints {
  const out: IHumanSwungLegJoints = {};
  const own: readonly (IHumanSwungLegLegBone | undefined)[] = HUMAN_SWUNG_LEG_LEG_AT[side];
  for (const joint of pose.joints)
    if (own[AutoMovieEngineBoneIndex[joint.bone]] !== undefined)
      out[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
  return out;
}
