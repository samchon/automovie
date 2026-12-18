import {
  AutoMovieCoreAnkleDorsiflexion,
  AutoMovieCoreMotionSampling,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FOOT_RELAX_PASSES } from "../../foot-support/HUMAN_FOOT_RELAX_PASSES";
import { humanFootHeadingPitch } from "../../foot-support/humanFootHeadingPitch";
import { humanFootRoll } from "../../foot-support/humanFootRoll";
import { prepareHumanFootLowest } from "../../foot-support/prepareHumanFootLowest";
import { prepareHumanFootRotation } from "../../foot-support/prepareHumanFootRotation";
import { WALK_LEG_ANKLE } from "../../locomotion/WALK_LEG_ANKLE";
import { prepareWalkLegLean } from "../../locomotion/prepareWalkLegLean";
import type { IClimbStairsFeetFoot } from "../IClimbStairsFeetFoot";

/**
 * Keep a swinging foot of a climb within the unloaded ankle's range.
 *
 * A foot that bears nothing dorsiflexes only to the passive range
 * (`AutoMovieCoreAnkleDorsiflexion.unloaded`), less the walking margin. As the
 * knee lifts the foot over a nosing, the shank leans forward over it; a sole
 * held flat there would need the loaded range. The foot turns its toes down by
 * what the shank's lean leaves, as the stair swing's ankle does (McFadyen and
 * Winter 1988, J Biomech 21(9):733: plantar flexion through the swing's lift),
 * and the ankle rises by how far the turn carries the sole's lowest point below
 * the flat sole's, so every point of the sole stays where the flat sole cleared
 * the flight. The raise moves the ankle, which changes the shank's lean, so the
 * clamp is read again on the moved ankle for a fixed count
 * ({@link HUMAN_FOOT_RELAX_PASSES}), as `ChainIkSolverPos_NR_JL::CartToJnt` of
 * `orocos/orocos_kinematics_dynamics` at de3e8ea92c
 * (`orocos_kdl/src/chainiksolverpos_nr_jl.cpp`, LGPL-2.1) clamps each joint to
 * `[q_min, q_max]` after every step of its bounded iteration. The onset is
 * rounded over the margin by the quadratic smooth minimum
 * (`AutoMovieCoreMotionSampling.prepareSmoothMinimum`), as the footwork's swing
 * does (`prepareHumanFootwork`), so the correction starts at zero rate, and it
 * is weighed by the swing's share away from its rocker
 * (`prepareClimbStairsSwing`), a minimum-jerk share that is zero at the
 * prints, so the foot leaves and meets each print without a jump. A bearing
 * foot is left as it is.
 *
 * Descending, the trailing foot swings out over a flight that falls away
 * under its toes, so they hang toward the tread below and the ankle keeps its
 * planned height; raising it there would lift the knee through the swing for
 * no clearance (the trailing swing's plantar flexion, McFadyen and Winter 1988).
 *
 * @param body The climber.
 * @param side The foot.
 * @param raise Whether the ankle rises to keep the flat sole's lowest height:
 *   ascending.
 * @returns The ranged foot, from the hip joint above it and the planned foot.
 */
export function prepareRangeClimbStairsSwing(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  raise: boolean,
): (hip: IAutoMovieVector3, foot: IClimbStairsFeetFoot) => IClimbStairsFeetFoot {
  const leanOf: ReturnType<typeof prepareWalkLegLean> = prepareWalkLegLean(body);
  const lowest: ReturnType<typeof prepareHumanFootLowest> = prepareHumanFootLowest(
    body,
    side,
  );
  const round: (a: number, b: number) => number =
    AutoMovieCoreMotionSampling.prepareSmoothMinimum(1);
  const ceiling: number = AutoMovieCoreAnkleDorsiflexion.unloaded - WALK_LEG_ANKLE;
  const width: number = WALK_LEG_ANKLE;
  return (hip: IAutoMovieVector3, foot: IClimbStairsFeetFoot): IClimbStairsFeetFoot => {
    if (foot.print !== undefined) return foot;
    const placement: IAutoMovieMotionHumanFoot.IPlacement = foot.placement;
    const { heading, pitch } = humanFootHeadingPitch(placement.rotation);
    const lean: ReturnType<typeof leanOf> = leanOf(heading);
    // The swing's own rocker share joins each print at rest.
    const weight: number = 1 - (foot.rocker ?? 0);
    const rangedAt = (ankle: IAutoMovieVector3): number => {
      const gap: number = ceiling - lean(hip, ankle) - pitch;
      return pitch + weight * (
        gap >= width
          ? 0
          : gap <= -width
            ? gap
            : width * round(0, gap / width)
      );
    };
    let ranged: number = rangedAt(placement.ankle);
    if (ranged === pitch) return foot;
    const turn: (pitch: number) => IAutoMovieQuaternion = prepareHumanFootRotation(
      heading,
      humanFootRoll(placement.rotation),
    );
    const flat: number = lowest(placement);
    let ankle: IAutoMovieVector3 = placement.ankle;
    let rotation: IAutoMovieQuaternion = placement.rotation;
    for (let pass: number = 0; pass < HUMAN_FOOT_RELAX_PASSES; ++pass) {
      rotation = turn(ranged);
      ankle = raise
        ? {
            ...placement.ankle,
            y: placement.ankle.y +
              Math.max(0, flat - lowest({ ankle: placement.ankle, rotation })),
          }
        : placement.ankle;
      if (pass + 1 < HUMAN_FOOT_RELAX_PASSES) ranged = rangedAt(ankle);
    }
    return { ...foot, placement: { ankle, rotation } };
  };
}
