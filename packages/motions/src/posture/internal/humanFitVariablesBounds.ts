import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import type { AutoMovieHumanoidBone, IAutoMovieAngleRange, IAutoMovieMotionHumanJacobian, IAutoMovieMotionHumanQuadraticProgram } from "@automovie/interface";
import { humanFitVariablesReach } from "./humanFitVariablesReach";
import { humanFitVariablesUnit } from "./humanFitVariablesUnit";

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
