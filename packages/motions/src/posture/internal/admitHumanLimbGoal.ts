import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Admit a limb goal into a fit only when its required point and bend are given
 * and every number it places the limb by is finite: its point, bend, rotation
 * and contact. A NaN or an infinity reaching
 * the solver turns no rotation the frame reads, and the engine's rotation
 * recovery recurses on it without end, so the goal is refused at the fit's
 * door with the limb and the field named. A goal attached to a bone (`on`) is
 * read in that bone's frame and checked the same way.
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

/*
 * A vector's coordinates.
 */
const VECTOR: readonly string[] = ["x", "y", "z"];

/*
 * A quaternion's coordinates.
 */
const QUATERNION: readonly string[] = ["x", "y", "z", "w"];
