import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";

import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import type { prepareCheckHumanReach } from "../reach-placement/prepareCheckHumanReach";
import { prepareInfluenceKeyWeight } from "../trunk-authoring/prepareInfluenceKeyWeight";
import type { IHumanTrunkCrouchRoom } from "../trunk-crouch/IHumanTrunkCrouchRoom";
import type { prepareHumanTrunkCrouchRoom } from "../trunk-crouch/prepareHumanTrunkCrouchRoom";
import type { IHumanTrunkPoseCrouchFit } from "../trunk-pose/IHumanTrunkPoseCrouchFit";
import { prepareHumanTrunkPoseCrouched } from "../trunk-pose/prepareHumanTrunkPoseCrouched";
import type { IReachMiss } from "./IReachMiss";

/**
 * Intersect the arm spheres and planted legs along the pelvis descent line,
 * as in Unreal Foot Placement's FindPelvisOffsetRangeForLimb. For a shoulder
 * height y above its target and horizontal separation h, the admissible
 * downward travel is y ± sqrt(reach² − h²). Both ends matter when one
 * lowering serves several goals. Divide by each arrival's share of depth.
 *
 * The interval is exact at a fixed tilt and setback. Recompute on the chosen
 * depth because a hip limit can redistribute tilt to the spine, or ankle
 * flexion can require a larger setback. In the latter case the straight
 * ankle bound applies only to the current posture. Check the next posture
 * with its own setback. The caller verifies the assembled tracks and any
 * moving target frames.
 */
export function prepareReachDepth(
  influence: IAutoMovieMotionInfluence,
  keys: readonly IHumanChangeKey[],
  misses: readonly IReachMiss[],
  check: ReturnType<typeof prepareCheckHumanReach>,
  roomOf: ReturnType<typeof prepareHumanTrunkCrouchRoom>,
): (
  fitAt: (depth: number) => IHumanTrunkPoseCrouchFit | undefined,
  retreat: boolean,
) => number | null {
  const weightOf: (t: number) => number = prepareInfluenceKeyWeight(influence);
  const arrivals = misses.map((miss: IReachMiss) => ({
    miss,
    weight: weightOf(miss.baseTime),
  }));
  const stances = keys.map((key: IHumanChangeKey) => ({
    key,
    weight: weightOf(key.time),
  }));
  return (fitAt, retreat): number | null => {
    let depth: number = 0;
    for (;;) {
      const fit: IHumanTrunkPoseCrouchFit | undefined = fitAt(depth);
      if (fit === undefined) return null;
      const lowered: ReturnType<typeof prepareHumanTrunkPoseCrouched> =
        prepareHumanTrunkPoseCrouched(fit);
      let lower: number = 0;
      let upper: number = Infinity;
      const plant = (
        posture: IAutoMovieMotionHumanPosture,
        weight: number,
      ): void => {
        const room: IHumanTrunkCrouchRoom | undefined = roomOf(
          posture,
          fit.feet,
        );
        if (room === undefined) return;
        if (room.drop < -AutoMovieCoreFilmTolerance.REFINEMENT)
          upper = -Infinity;
        else if (!retreat && weight > 0)
          upper = Math.min(upper, Math.max(0, room.drop) / weight);
      };
      for (const { miss, weight } of arrivals) {
        const posture: IAutoMovieMotionHumanPosture = lowered(
          miss.posture,
          weight,
        );
        const { target, reach } = miss.gap;
        const { root, distance }: IAutoMovieMotionHumanReach.ICheck = check(
          posture,
          target,
        );
        if (weight === 0) {
          if (distance > reach) return null;
        } else {
          const x: number = root.x - target.x;
          const z: number = root.z - target.z;
          const y: number = root.y - target.y;
          const span: number = reach * reach - (x * x + z * z);
          if (span < 0) return null;
          const radius: number = Math.sqrt(span);
          lower = Math.max(lower, (y - radius) / weight);
          upper = Math.min(upper, (y + radius) / weight);
        }
        plant(posture, weight);
        if (lower > upper) return null;
      }
      for (const { key, weight } of stances) {
        plant(lowered(key.beneath, weight), weight);
        if (lower > upper) return null;
      }
      if (!Number.isFinite(lower)) return null;
      if (lower <= AutoMovieCoreFilmTolerance.REFINEMENT) return depth + lower;
      depth += lower;
    }
  };
}
