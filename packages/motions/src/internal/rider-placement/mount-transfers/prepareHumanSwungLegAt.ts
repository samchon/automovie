import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import { HUMAN_MOUNT_PUSH_DORSAL } from "./HumanMountPush";
import type { IHumanSwungLegKeys } from "./IHumanSwungLegKeys";
import type { IHumanSwungLegJoints } from "./IHumanSwungLegJoints";
import { HUMAN_SWUNG_LEG_LEGS } from "./HUMAN_SWUNG_LEG_LEGS";
import { humanSwungLegBounds } from "./humanSwungLegBounds";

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
  for (const { bone, foot } of [...HUMAN_SWUNG_LEG_LEGS.left, ...HUMAN_SWUNG_LEG_LEGS.right]) {
    const first: readonly [number, number, number] | undefined =
      keys.from[bone];
    const last: readonly [number, number, number] | undefined =
      keys.to[bone];
    const peak: readonly [number, number, number] | undefined =
      keys.apex[bone];
    if (first === undefined || last === undefined || peak === undefined)
      continue;
    const limits = (axis: AtAngleAxis): readonly [number, number] => {
      const [low, bound]: readonly [number, number] = humanSwungLegBounds(
        body,
        bone,
        axis,
      );
      const high: number =
        axis === 0 && foot
          ? Math.min(
              bound,
              Math.max(HUMAN_MOUNT_PUSH_DORSAL, first[0], last[0]),
            )
          : bound;
      return [low, high];
    };
    bones.push({
      bone,
      first,
      last,
      peak,
      limits: [limits(0), limits(1), limits(2)],
    });
  }
  return (ratio: number): IHumanSwungLegJoints => {
    const s: number = Math.min(1, Math.max(0, ratio));
    const out: IHumanSwungLegJoints = {};
    for (const { bone, first, last, peak, limits } of bones) {
      const angle = (axis: AtAngleAxis): number => {
        const value: number =
          first[axis] +
          (last[axis] - first[axis]) * s +
          4 * s * (1 - s) * (peak[axis] - (first[axis] + last[axis]) / 2);
        const [low, high]: readonly [number, number] = limits[axis]!;
        return Math.min(high, Math.max(low, value));
      };
      out[bone] = [angle(0), angle(1), angle(2)];
    }
    return out;
  };
}

/**
 * A bone's three keys and each axis's bounds, low and high.
 */
interface IHumanSwungLegBoneKeys {
  bone: AutoMovieHumanoidBone;
  first: readonly [number, number, number];
  last: readonly [number, number, number];
  peak: readonly [number, number, number];
  limits: readonly [
    readonly [number, number],
    readonly [number, number],
    readonly [number, number],
  ];
}

/**
 * The alternatives of `AtAngleAxis`'s site.
 */
type AtAngleAxis = 0 | 1 | 2;
