import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanLimbGoalWorld } from "./prepareHumanLimbGoalWorld";
import { preparePoseBones } from "./preparePoseBones";
import { humanLimbChain } from "./humanLimbChain";

/*
 * Admit a limb goal into a fit only when its required point and bend are given
 * and every number it places the limb by is finite: its point, bend, rotation
 * and contact. A NaN or an infinity reaching the solver turns no rotation the
 * frame reads, and the engine's rotation recovery recurses on it without end,
 * so the goal is refused at the fit's door with the limb and the field named.
 * A goal attached to a bone (`on`) is read in that bone's frame and checked
 * the same way. An exact goal's reach is admitted by `prepareAdmitHumanLimbReach`.
 * Parameter limb: The limb.
 * Returns: The admission of a goal, which it gives back unchanged.
 * A `parameter` refusal on `<limb>.<field>` (`rightArm.point`) whose value is
 * the field.
 */
export function prepareAdmitHumanLimbGoal(
  limb: AutoMovieHumanLimb,
): (goal: IAutoMovieHumanLimbGoal) => IAutoMovieHumanLimbGoal {
  function missing(field: string): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${limb}.${field}`,
      value: undefined,
      feasible: null,
      reason: `the ${limb}'s goal has no ${field}`,
      fix: `give the goal its ${field}, world metres`,
    });
  }
  function malformed(
    field: string,
    value: object,
    text: string,
  ): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${limb}.${field}`,
      value,
      feasible: null,
      reason: `the ${limb}'s goal ${field} (${text}) is not a finite number in every coordinate`,
      fix: "give the goal finite world coordinates",
    });
  }
  function vector(field: string, v: IAutoMovieVector3): void {
    if (Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z))
      return;
    throw malformed(
      field,
      v,
      `x ${String(v.x)}, y ${String(v.y)}, z ${String(v.z)}`,
    );
  }
  function quaternion(field: string, q: IAutoMovieQuaternion): void {
    if (
      Number.isFinite(q.x) &&
      Number.isFinite(q.y) &&
      Number.isFinite(q.z) &&
      Number.isFinite(q.w)
    )
      return;
    throw malformed(
      field,
      q,
      `x ${String(q.x)}, y ${String(q.y)}, z ${String(q.z)}, w ${String(q.w)}`,
    );
  }
  return (goal: IAutoMovieHumanLimbGoal): IAutoMovieHumanLimbGoal => {
    // `point` and `bend` are required: an untyped caller may still omit them.
    if (goal.point === undefined) throw missing("point");
    vector("point", goal.point);
    if (goal.bend === undefined) throw missing("bend");
    vector("bend", goal.bend);
    if (goal.rotation !== undefined) quaternion("rotation", goal.rotation);
    if (goal.contact !== undefined) vector("contact", goal.contact);
    return goal;
  };
}

/*
 * How far past the limb's reach an exact goal may lie before it is refused,
 * metres: the millimetre the fit and the planner read positions to.
 */
export const ADMIT_HUMAN_LIMB_GOAL_REACH_TOLERANCE: number = 0.001;

/*
 * Admit an exact goal (`IAutoMovieHumanLimbGoal.reach`) only within the
 * limb's reach: its end-joint point no farther from the limb's root joint
 * (shoulder or hip), as the pose before the fit places it, than the limb's
 * two segments reach, plus `REACH_TOLERANCE`. A goal attached to a bone is
 * read in the world first (`prepareHumanLimbGoalWorld`). A goal that reaches
 * `"toward"` (the default) is admitted as it is: the limb stops short of it.
 * Parameter body: The performer's body.
 * Parameter limb: The limb.
 * Returns: The admission, at the pose before the fit, of a goal, which it gives
 * back unchanged.
 * A `reach` refusal on `<limb>.point` whose value is the shortfall,
 * millimetres.
 */
export function prepareAdmitHumanLimbReach(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
): (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
) => IAutoMovieHumanLimbGoal {
  const chain: IAutoMoviePlantChain = humanLimbChain(limb);
  const demanded: readonly AutoMovieHumanoidBone[] = [
    chain.upper,
    chain.lower,
    chain.effector,
  ];
  const upper: number = AutoMovieEngineBoneIndex[chain.upper];
  const lower: number = AutoMovieEngineBoneIndex[chain.lower];
  const effector: number = AutoMovieEngineBoneIndex[chain.effector];
  const world: ReturnType<typeof prepareHumanLimbGoalWorld> =
    prepareHumanLimbGoalWorld(body, limb);
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    demanded,
  );
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
  ): IAutoMovieHumanLimbGoal => {
  if (goal.reach !== "exact") return goal;
  const bones: ReturnType<typeof read> =
    goal.on === undefined || demanded.includes(goal.on)
      ? read(pose)
      : preparePoseBones(body, [...demanded, goal.on])(pose);
  const root: IAutoMovieVector3 = bones[upper]!.worldPosition;
  const middle: IAutoMovieVector3 = bones[lower]!.worldPosition;
  const end: IAutoMovieVector3 = bones[effector]!.worldPosition;
  const length: number =
    AutoMovieEngineVector3.distance(root, middle) +
    AutoMovieEngineVector3.distance(middle, end);
  const point: IAutoMovieVector3 = world(pose, goal, () => bones).point;
  const distance: number = AutoMovieEngineVector3.distance(root, point);
  if (distance <= length + ADMIT_HUMAN_LIMB_GOAL_REACH_TOLERANCE) return goal;
  const short: number = (distance - length) * 1000;
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: `${limb}.point`,
    value: short,
    feasible: { kind: "range", minimum: 0, maximum: length, unit: "m" },
    reason: `the ${limb}'s exact goal lies ${short.toFixed(1)} mm past its reach: ${distance.toFixed(3)} m from its root joint, which its segments reach ${length.toFixed(3)} m from`,
    fix: "bring the goal within the limb's reach, or let the limb reach toward it",
  });
  };
}
