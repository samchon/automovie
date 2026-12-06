import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanPostureCorrection } from "./IHumanPostureCorrection";

/**
 * Carry a neighbouring knot's accepted correction onto a new nominal posture.
 *
 * The root, the trunk angles and every joint move by the difference between
 * the correction's corrected and nominal postures; a joint one side leaves
 * unwritten reads zero. Within one fixed contact phase this seeds the next
 * knot's fit at the previous solution relative to its own nominal pose, as
 * TOWR shares a stance end-effector between phase nodes
 * (`NodesVariablesEEMotion::GetPhaseBasedEEParameterization`,
 * towr/src/nodes_variables_phase_based.cc, d6c6787) and OMPL projects each
 * next state from the last valid one (`ProjectedStateSpace::discreteGeodesic`,
 * ompl/src/ompl/base/spaces/constraint/src/ProjectedStateSpace.cpp, 3267656).
 *
 * @param nominal The new knot's nominal posture, with every joint written.
 * @param correction The previous knot's accepted correction.
 * @returns The seeded posture, with no limb goals.
 */
export function seedHumanPostureCorrection(
  nominal: IAutoMovieMotionHumanPosture,
  correction: IHumanPostureCorrection,
): IAutoMovieMotionHumanPosture {
  const { from, to } = correction;
  const joints: IAutoMovieMotionHumanPosture["joints"] = { ...nominal.joints };
  const moved: Set<AutoMovieHumanoidBone> = new Set([
    ...(Object.keys(from.joints) as AutoMovieHumanoidBone[]),
    ...(Object.keys(to.joints) as AutoMovieHumanoidBone[]),
  ]);
  for (const bone of moved) {
    const base: readonly [number, number, number] = nominal.joints[bone] ?? [0, 0, 0];
    const was: readonly [number, number, number] = from.joints[bone] ?? [0, 0, 0];
    const now: readonly [number, number, number] = to.joints[bone] ?? [0, 0, 0];
    joints[bone] = [
      base[0] + now[0] - was[0],
      base[1] + now[1] - was[1],
      base[2] + now[2] - was[2],
    ];
  }
  return {
    ...nominal,
    root: AutoMovieEngineVector3.add(
      nominal.root,
      AutoMovieEngineVector3.subtract(to.root, from.root),
    ),
    yaw: nominal.yaw + to.yaw - from.yaw,
    pitch: nominal.pitch + to.pitch - from.pitch,
    roll: nominal.roll + to.roll - from.roll,
    joints,
    limbs: {},
  };
}
