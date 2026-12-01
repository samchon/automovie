import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanLimbGoalWorld } from "./humanLimbGoalWorld";
import { poseBones } from "./poseBones";
import { humanLimbChain } from "./humanLimbChain";

/*
 * Admit a limb goal into a fit only when its required point and bend are given
 * and every number it places the limb by is finite: its point, bend, rotation
 * and contact. A NaN or an infinity reaching the solver turns no rotation the
 * frame reads, and the engine's rotation recovery recurses on it without end,
 * so the goal is refused at the fit's door with the limb and the field named.
 * A goal attached to a bone (`on`) is read in that bone's frame and checked
 * the same way. An exact goal's reach is admitted by `admitHumanLimbGoal.reach`.
 * Parameter limb: The limb.
 * Parameter goal: The goal.
 * Returns: The goal, unchanged.
 * A `parameter` refusal on `<limb>.<field>` (`rightArm.point`) whose value is
 * the field.
 */
export function admitHumanLimbGoal(
  limb: AutoMovieHumanLimb,
  goal: IAutoMovieHumanLimbGoal,
): IAutoMovieHumanLimbGoal {
  const fields: readonly [string, object | undefined, readonly string[]][] = [
    ["point", goal.point, VECTOR],
    ["bend", goal.bend, VECTOR],
    ["rotation", goal.rotation, QUATERNION],
    ["contact", goal.contact, VECTOR],
  ];
  for (const [field, given, keys] of fields) {
    // `point` and `bend` are required: an untyped caller may still omit them.
    if (given === undefined && (field === "point" || field === "bend"))
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `${limb}.${field}`,
        value: given,
        feasible: null,
        reason: `the ${limb}'s goal has no ${field}`,
        fix: `give the goal its ${field}, world metres`,
      });
    if (given === undefined) continue;
    const value: Readonly<Record<string, unknown>> = given as Readonly<
      Record<string, unknown>
    >;
    if (keys.every((k: string): boolean => Number.isFinite(value[k]))) continue;
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: `${limb}.${field}`,
      value,
      feasible: null,
      reason: `the ${limb}'s goal ${field} (${keys
        .map((k: string): string => `${k} ${String(value[k])}`)
        .join(", ")}) is not a finite number in every coordinate`,
      fix: "give the goal finite world coordinates",
    });
  }
  return goal;
}

export namespace admitHumanLimbGoal {
  /*
   * How far past the limb's reach an exact goal may lie before it is refused,
   * metres: the millimetre the fit and the planner read positions to.
   */
  export const REACH_TOLERANCE: number = 0.001;

  /*
   * Admit an exact goal (`IAutoMovieHumanLimbGoal.reach`) only within the
   * limb's reach: its end-joint point no farther from the limb's root joint
   * (shoulder or hip), as the pose before the fit places it, than the limb's
   * two segments reach, plus `REACH_TOLERANCE`. A goal attached to a bone is
   * read in the world first (`humanLimbGoalWorld`). A goal that reaches
   * `"toward"` (the default) is admitted as it is: the limb stops short of it.
   * Parameter body: The performer's body.
   * Parameter pose: The pose before the fit.
   * Parameter limb: The limb.
   * Parameter goal: The goal.
   * Returns: The goal, unchanged.
   * A `reach` refusal on `<limb>.point` whose value is the shortfall,
   * millimetres.
   */
  export function reach(
    body: IAutoMovieMotionHumanBody,
    pose: IAutoMoviePose,
    limb: AutoMovieHumanLimb,
    goal: IAutoMovieHumanLimbGoal,
  ): IAutoMovieHumanLimbGoal {
    if (goal.reach !== "exact") return goal;
    const chain: IAutoMoviePlantChain = humanLimbChain(limb);
    const bones = poseBones(
      body,
      pose,
      undefined,
      new Set([chain.upper, chain.lower, chain.effector]),
    );
    const root: IAutoMovieVector3 = bones.get(chain.upper)!.worldPosition;
    const middle: IAutoMovieVector3 = bones.get(chain.lower)!.worldPosition;
    const end: IAutoMovieVector3 = bones.get(chain.effector)!.worldPosition;
    const length: number =
      AutoMovieEngineVector3.distance(root, middle) +
      AutoMovieEngineVector3.distance(middle, end);
    const point: IAutoMovieVector3 = humanLimbGoalWorld(
      body,
      pose,
      limb,
      goal,
    ).point;
    const distance: number = AutoMovieEngineVector3.distance(root, point);
    if (distance <= length + REACH_TOLERANCE) return goal;
    const short: number = (distance - length) * 1000;
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: `${limb}.point`,
      value: short,
      feasible: { kind: "range", minimum: 0, maximum: length, unit: "m" },
      reason: `the ${limb}'s exact goal lies ${short.toFixed(1)} mm past its reach: ${distance.toFixed(3)} m from its root joint, which its segments reach ${length.toFixed(3)} m from`,
      fix: "bring the goal within the limb's reach, or let the limb reach toward it",
    });
  }
}

/*
 * A vector's coordinates.
 */
const VECTOR: readonly string[] = ["x", "y", "z"];

/*
 * A quaternion's coordinates.
 */
const QUATERNION: readonly string[] = ["x", "y", "z", "w"];
