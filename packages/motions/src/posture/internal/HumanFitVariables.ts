import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieAngleRange, IAutoMovieMotionHumanJacobian, IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";
import { HumanFitVariablesData } from "./HumanFitVariablesData";

/*
 * The whole body's variables, the set a fit moves when none is given: the
 * root's place, its pitch and roll (the heading the law faces kept), then the
 * angles.
 */
export const HUMAN_FIT_VARIABLES_BODY: readonly IAutoMovieMotionHumanJacobian.IVariable[] = [
  { kind: "place", axis: "x" },
  { kind: "place", axis: "y" },
  { kind: "place", axis: "z" },
  { kind: "heading", axis: "pitch" },
  { kind: "heading", axis: "roll" },
  ...HumanFitVariablesData.ANGLES.map(
    ([bone, axis]: readonly [
      AutoMovieHumanoidBone,
      BODY2,
    ]): IAutoMovieMotionHumanJacobian.IVariable => ({
      kind: "angle",
      bone,
      axis,
    }),
  ),
];

/*
 * The posture the variables write over another.
 * Parameter variables: The variables.
 * Parameter posture: The posture written over.
 * Parameter x: The values.
 * Returns: The posture with the values written, by its joint angles alone.
 */
export function humanFitVariablesWritten(
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
  posture: IAutoMovieMotionHumanPosture,
  x: Float64Array,
): IAutoMovieMotionHumanPosture {
  const root: IWrittenRoot = { ...posture.root };
  const heading: IWrittenHeading = {
    yaw: posture.yaw,
    pitch: posture.pitch,
    roll: posture.roll,
  };
  const joints: IAutoMovieMotionHumanPosture["joints"] = {
    ...posture.joints,
  };
  let changed:
    | Partial<Record<AutoMovieHumanoidBone, [number, number, number]>>
    | undefined;
  variables.forEach(
    (v: IAutoMovieMotionHumanJacobian.IVariable, i: number): void => {
      if (v.kind === "place") root[v.axis] = x[i]!;
      else if (v.kind === "heading") heading[v.axis] = x[i]!;
      else {
        let set: [number, number, number] | undefined = changed?.[v.bone];
        if (set === undefined) {
          const was: readonly [number, number, number] =
            joints[v.bone] ?? ZERO_JOINT;
          set = [was[0], was[1], was[2]];
          (changed ??= {})[v.bone] = set;
        }
        set[v.axis] = x[i]!;
        joints[v.bone] = set;
      }
    },
  );
  return { ...posture, root, ...heading, joints, limbs: {} };
}

/*
 * Each variable's rows for one step, in solved units: within its range and
 * the trust region. An axis the table locks, or one set outside its range
 * (which the resolver clamps), does not move.
 * Parameter variables: The variables.
 * Parameter x: The values the step starts from.
 * Parameter radius: The trust region's share of its widest.
 * Returns: One row per variable.
 */
export function humanFitVariablesBounds(
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
  x: Float64Array,
  radius: number,
): IAutoMovieMotionHumanQuadraticProgram.IRow[] {
  return variables.map(
    (
      v: IAutoMovieMotionHumanJacobian.IVariable,
      i: number,
    ): IAutoMovieMotionHumanQuadraticProgram.IRow => {
      const span: Readonly<IAutoMovieAngleRange> | null = range(v);
      const step: number = humanFitVariablesReach(v) * radius;
      const lo: number =
        span === null ? 0 : Math.max(-step, span.min - x[i]!);
      const hi: number = span === null ? 0 : Math.min(step, span.max - x[i]!);
      return {
        key: `bound:${i}`,
        index: [i],
        coef: [1],
        l: lo <= hi ? lo / humanFitVariablesUnit(v) : 0,
        u: lo <= hi ? hi / humanFitVariablesUnit(v) : 0,
      };
    },
  );
}

/*
 * A variable's step in the widest trust region, in its own unit: the most
 * `bounds` lets it move at a radius of one.
 * Parameter v: The variable.
 * Returns: The step, metres or degrees.
 */
export function humanFitVariablesReach(v: IAutoMovieMotionHumanJacobian.IVariable): number {
  return v.kind === "place" ? STEP[0] : STEP[1];
}

/*
 * A variable's resolution.
 * Parameter v: The variable.
 * Returns: The resolution, in the variable's own unit.
 */
export function humanFitVariablesResolution(
  v: IAutoMovieMotionHumanJacobian.IVariable,
): number {
  return v.kind === "place" ? RESOLUTION[0] : RESOLUTION[1];
}

/*
 * A variable's solved unit.
 * Parameter v: The variable.
 * Returns: The unit, in the variable's own.
 */
export function humanFitVariablesUnit(v: IAutoMovieMotionHumanJacobian.IVariable): number {
  return v.kind === "place" ? UNIT[0] : UNIT[1];
}

/*
 * A variable's weight in the objective.
 * Parameter v: The variable.
 * Returns: The weight, per square of the variable's own unit.
 */
export function humanFitVariablesWeight(v: IAutoMovieMotionHumanJacobian.IVariable): number {
  return v.kind === "place"
    ? WEIGHT[0]
    : v.kind === "heading"
      ? WEIGHT[1]
      : WEIGHT[2];
}

/*
 * How far one step may move a variable, metres or degrees: the
 * linearisation's widest trust region.
 */
const STEP: readonly [number, number] = [0.08, 12];

/*
 * A variable's resolution, metres or degrees: a change under it is no change
 * of the posture a film shows.
 */
const RESOLUTION: readonly [number, number] = [0.002, 0.25];

/*
 * The unit a variable is solved in, in its own: a place in centimetres, an
 * angle in degrees.
 */
const UNIT: readonly [number, number] = [0.01, 1];

/*
 * A place's weight per square metre, a heading's per square degree and a
 * joint's per square degree.
 */
const WEIGHT: readonly [number, number, number] = [1e4, 2, 1];

/*
 * The existing absent-joint clinical zero, borrowed only while constructing a
 * fresh owned tuple.
 */
const ZERO_JOINT: readonly [number, number, number] = [0, 0, 0];

/*
 * A variable's range: unbounded for the root, the table's for a joint, null
 * for an axis the table locks.
 */
function range(
  v: IAutoMovieMotionHumanJacobian.IVariable,
): Readonly<IAutoMovieAngleRange> | null {
  if (v.kind !== "angle") return UNBOUNDED;
  const joint: (typeof AutoMovieEngineDefaultHumanoidRom)[AutoMovieHumanoidBone] =
    AutoMovieEngineDefaultHumanoidRom[v.bone];
  const span: IAutoMovieAngleRange | null | undefined =
    joint === undefined
      ? null
      : v.axis === 0
        ? joint.flexion
        : v.axis === 1
          ? joint.abduction
          : joint.twist;
  return span ?? null;
}

/*
 * One private read-only interval for root variables; joint intervals remain
 * the current table's own records.
 */
const UNBOUNDED: Readonly<IAutoMovieAngleRange> = {
  min: -Infinity,
  max: Infinity,
};

type IWrittenHeading = { yaw: number; pitch: number; roll: number };

type IWrittenRoot = { x: number; y: number; z: number };

type BODY2 = 0 | 1 | 2;
