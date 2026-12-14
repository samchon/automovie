import type {
  IAutoMovieAngleRange,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { HUMAN_MOUNT_PUSH_DORSAL } from "./HUMAN_MOUNT_PUSH_DORSAL";
import { HUMAN_SWUNG_LEG_LEGS } from "./HUMAN_SWUNG_LEG_LEGS";
import type { IHumanSwungLegJoints } from "./IHumanSwungLegJoints";
import type { IHumanSwungLegKeys } from "./IHumanSwungLegKeys";
import { humanSwungLegBounds } from "./humanSwungLegBounds";
import type { AtAngleAxis } from "./prepareHumanSwungLegAt-operations/AtAngleAxis";
import type { IHumanSwungLegBoneKeys } from "./prepareHumanSwungLegAt-operations/IHumanSwungLegBoneKeys";

/**
 * The leg's joints a share of the way through its window: each angle on the
 * quadratic through the three keys, `from + (to - from) s + 4 s (1 - s)
 * (apex
 *
 * - (from + to) / 2)`, held within its range of motion, and a foot that bears
 *   nothing held within the unloaded ankle's dorsal range
 *   (`HumanMountPush.DORSAL`) unless an end key itself bends it further.
 * Parameter body: The body, whose joint ranges are read.
 * Parameter keys: The keys.
 * Parameter ratio: 0 where the window opens to 1 where it closes.
 * Returns: The joints.
 */
export function prepareHumanSwungLegAt(
  body: IAutoMovieMotionHumanBody,
  keys: IHumanSwungLegKeys,
): (ratio: number) => IHumanSwungLegJoints {
  // Each bone the keys hold, with its keys and each axis's bounds, fixed by the keys.
  const bones: IHumanSwungLegBoneKeys[] = [];
  for (const { bone, foot } of [
    ...HUMAN_SWUNG_LEG_LEGS.left,
    ...HUMAN_SWUNG_LEG_LEGS.right,
  ]) {
    const first: readonly [number, number, number] | undefined =
      keys.from[bone];
    const last: readonly [number, number, number] | undefined =
      keys.to[bone];
    const peak: readonly [number, number, number] | undefined =
      keys.apex[bone];
    if (first === undefined || last === undefined || peak === undefined)
      continue;
    const travel: IHumanSwungLegBoneKeys["travel"] = [
      last[0] - first[0],
      last[1] - first[1],
      last[2] - first[2],
    ];
    const offset: IHumanSwungLegBoneKeys["offset"] = [
      peak[0] - (first[0] + last[0]) / 2,
      peak[1] - (first[1] + last[1]) / 2,
      peak[2] - (first[2] + last[2]) / 2,
    ];
    bones.push({
      bone,
      first,
      travel,
      offset,
      limits: humanSwungLegBounds(body, bone),
      dorsal: foot
        ? Math.max(HUMAN_MOUNT_PUSH_DORSAL, first[0], last[0])
        : Infinity,
    });
  }
  return (ratio: number): IHumanSwungLegJoints => {
    const s: number = Math.min(1, Math.max(0, ratio));
    const out: IHumanSwungLegJoints = {};
    const lift: number = 4 * s * (1 - s);
    for (const { bone, first, travel, offset, limits, dorsal } of bones) {
      function angle(axis: AtAngleAxis, flexion: number): number {
        const value: number =
          first[axis] + travel[axis] * s + lift * offset[axis];
        const { min, max }: IAutoMovieAngleRange = limits(axis, flexion);
        return Math.min(max, Math.max(min, value));
      }
      const flexion: number = Math.min(dorsal, angle(0, 0));
      out[bone] = [flexion, angle(1, flexion), angle(2, flexion)];
    }
    return out;
  };
}
