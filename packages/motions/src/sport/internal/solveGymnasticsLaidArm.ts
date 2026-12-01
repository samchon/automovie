import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHingedArmSwivel,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { handReach } from "../../everyday/internal/handReach";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { readHumanLimbSeed } from "../../posture/internal/readHumanLimbSeed";

/*
 * Prepare a wheel's laid arm (`GymnasticsWheelPlants`) solved on its laid goal
 * at the carried arm's own swivel and branch (`readHumanLimbSeed` of the shown
 * pose, prescribed), so the solve keeps the elbow's side and the forearm's turn
 * the carried arm has and follows it continuously as the body turns; returned
 * as the joints the solve changes from the shown arm, which the plants write as
 * joints so no later fit of a goal chooses another turn of the arm.
 * Parameter body: The body.
 * Parameter limb: The arm.
 * Returns: The reader of the changed joints, clinical degrees by bone, from the
 * carried posture (its limb goals unread), the carried posture's resolved pose,
 * the laid palm's arm goal and the laid hand's finger joints.
 */
export function prepareSolveGymnasticsLaidArm(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (
  posture: IAutoMovieMotionHumanPosture,
  shown: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  digits: IAutoMovieMotionHumanPosture["joints"],
) => (readonly [number, number, number] | undefined)[] {
  const side: AutoMovieHumanSide = limb === "leftArm" ? "left" : "right";
  const goalOf: (
    value: IAutoMovieHumanLimbGoal,
  ) => IAutoMovieMotionHumanPosture["limbs"] = prepareLimbRecord(limb);
  const nearOf: (
    value: IAutoMovieSwivelNear,
  ) => IAutoMovieMotionHumanResolveHumanPosture.INear =
    prepareLimbRecord(limb);
  return (
    posture: IAutoMovieMotionHumanPosture,
    shown: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
    digits: IAutoMovieMotionHumanPosture["joints"],
  ): (readonly [number, number, number] | undefined)[] => {
    const seed: IAutoMovieSwivelSeed | null = readHumanLimbSeed(
      body,
      shown,
      limb,
    );
    const laid: IAutoMovieMotionHumanPosture = {
      ...posture,
      joints: { ...posture.joints, ...digits },
    };
    // The palm is laid by its surface point; the hand's own colliders reach a
    // little past that surface at its heel and borders, by the laid hand's own
    // depth along the floor's normal (`handReach`, read in the hand's frame at
    // the goal's turn), so the goal is laid that much higher before its one
    // solve: the hand rests on the floor, never in it.
    const depth: number =
      goal.rotation === undefined
        ? 0
        : Math.max(
            0,
            handReach(
              body,
              { ...laid, limbs: {} },
              side,
              goal.rotation,
              "palm",
              "flat",
            )(DOWN),
          );
    const solved: IAutoMoviePose = resolveHumanPosture(
      body,
      {
        ...laid,
        limbs: goalOf(
          depth > 0
            ? { ...goal, point: { ...goal.point, y: goal.point.y + depth } }
            : goal,
        ),
      },
      {
        near:
          seed === null
            ? {}
            : nearOf({
                ...seed,
                tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
                prescribed: true,
              }),
      },
    ).pose;
    const before: (IAutoMovieJointPose | undefined)[] = [];
    for (const j of shown.joints) before[AutoMovieEngineBoneIndex[j.bone]] = j;
    const changed: (readonly [number, number, number] | undefined)[] = [];
    for (const at of solved.joints) {
      const was: IAutoMovieJointPose | undefined =
        before[AutoMovieEngineBoneIndex[at.bone]];
      const to: readonly [number, number, number] = [
        at.flexion ?? 0,
        at.abduction ?? 0,
        at.twist ?? 0,
      ];
      if (
        Math.abs(to[0] - (was?.flexion ?? 0)) +
          Math.abs(to[1] - (was?.abduction ?? 0)) +
          Math.abs(to[2] - (was?.twist ?? 0)) >
        1e-9
      )
        changed[AutoMovieEngineBoneIndex[at.bone]] = to;
    }
    return changed;
  };
}

/*
 * Prepare the record that holds one value on one limb.
 */
function prepareLimbRecord<Value>(
  limb: AutoMovieHumanLimb,
): (value: Value) => Partial<Record<AutoMovieHumanLimb, Value>> {
  switch (limb) {
    case "leftArm":
      return (value: Value): Partial<Record<AutoMovieHumanLimb, Value>> => ({
        leftArm: value,
      });
    case "rightArm":
      return (value: Value): Partial<Record<AutoMovieHumanLimb, Value>> => ({
        rightArm: value,
      });
    case "leftLeg":
      return (value: Value): Partial<Record<AutoMovieHumanLimb, Value>> => ({
        leftLeg: value,
      });
    case "rightLeg":
      return (value: Value): Partial<Record<AutoMovieHumanLimb, Value>> => ({
        rightLeg: value,
      });
  }
}

/*
 * The floor's inward normal, world: straight down.
 */
const DOWN: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
