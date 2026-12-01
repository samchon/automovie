import { HUMAN_PATH_PARAMETERIZATION_INITIAL_X } from "./HUMAN_PATH_PARAMETERIZATION_INITIAL_X";
import type { IHumanPathParameterizationProblem } from "./IHumanPathParameterizationProblem";
import type { IHumanPathParameterizationResult } from "./IHumanPathParameterizationResult";
import type { IHumanPathParameterizationStages } from "./IHumanPathParameterizationStages";
import type { IHumanSeidelFeasible2 } from "./IHumanSeidelFeasible2";
import type { IHumanSeidelInfeasible } from "./IHumanSeidelInfeasible";
import { prepareSolveHumanPathStage } from "./solveHumanPathStage";
import { solveHumanPathStages } from "./solveHumanPathStages";

/*
 * Time-optimal path parameterisation by reachability analysis, TOPP-RA (Pham
 * and Pham 2018, "A new approach to time-optimal path parameterization based on
 * reachability analysis", IEEE T-RO 34(3):645), ported from
 * github.com/hungpham2511/toppra at commit
 * 8a2a9252e42089f1082d8d5d69b9852f32d0b338 (MIT, Copyright (c) 2017 Hung Pham):
 * `computePathParametrization`, the backward pass of `computeControllableSets`
 * (cpp/src/toppra/algorithm.cpp) from the end's velocity, then the greedy
 * forward pass of `TOPPRA::computeForwardPass`
 * (cpp/src/toppra/algorithm/toppra.cpp) from the start's.
 *
 * The path is given at its gridpoints as each coordinate's first and second
 * derivative by the path parameter s; the variables of each stage are the path
 * acceleration u and the squared path velocity x = ṡ². The premise is the
 * paper's (section II): the path is fixed, so a constraint reads the path at s
 * alone. Hollerbach's uniform time scaling (Hollerbach 1984, "Dynamic scaling
 * of manipulator trajectories", ASME J. Dyn. Syst. Meas. Control 106:102) is
 * the special case of one constant ṡ.
 * Parameter problem: The path, its constraints and its end velocities.
 * Returns: The squared path velocity at each gridpoint, the controllable sets
 * and how the solve ended.
 * When a velocity constraint bounds a quantity that does not
 * move away from zero (`BoxConstraint is infeasible`).
 */
export function parametrizeHumanPath(
  problem: IHumanPathParameterizationProblem,
): IHumanPathParameterizationResult {
  const stages: IHumanPathParameterizationStages =
    solveHumanPathStages(problem);
  const solve = stages.deltas.map((_delta: number, i: number) =>
    prepareSolveHumanPathStage(stages, i),
  );
  const n: number = problem.path.gridpoints.length - 1;
  const parametrization: number[] = new Array<number>(n + 1).fill(0);
  const controllable: [number, number][] = problem.path.gridpoints.map(
    (): [number, number] => [0, 0],
  );
  const upperControls: number[] = new Array<number>(n).fill(0);

  // computeControllableSets: the upper problem (`g_upper`) maximises x, the
  // lower (`g_lower`) minimises it.
  controllable[n] = [problem.end * problem.end, problem.end * problem.end];
  for (let i: number = n - 1; i >= 0; --i) {
    const next: [number, number] = controllable[i + 1]!;
    const up: IHumanSeidelFeasible2 | IHumanSeidelInfeasible =
      solve[i]!(
        [1e-9, -1],
        HUMAN_PATH_PARAMETERIZATION_INITIAL_X,
        next,
      );
    if (!up.feasible)
      return { status: "controllable", parametrization, controllable };
    controllable[i]![1] = up.optvar[1];
    upperControls[i] = up.optvar[0];
    const down: IHumanSeidelFeasible2 | IHumanSeidelInfeasible =
      solve[i]!(
        [-1e-9, 1],
        HUMAN_PATH_PARAMETERIZATION_INITIAL_X,
        next,
      );
    if (!down.feasible)
      return { status: "controllable", parametrization, controllable };
    controllable[i]![0] = Math.max(0, down.optvar[1]);
  }

  // TOPPRA::computeForwardPass.
  parametrization[0] = problem.start * problem.start;
  for (let i: number = 0; i < n; ++i) {
    const delta: number = stages.deltas[i]!;
    const x: number = parametrization[i]!;
    const solved: IHumanSeidelFeasible2 | IHumanSeidelInfeasible =
      solve[i]!(
        [-2 * delta, -1],
        [x, x],
        controllable[i + 1]!,
      );
    // At the upper bound of a controllable set the stage is degenerate, a
    // vertex admitting a single control, which the backward pass found.
    let u: number;
    if (solved.feasible) u = solved.optvar[0];
    else {
      if (x !== controllable[i]![1])
        return { status: "forward", parametrization, controllable };
      u = upperControls[i]!;
    }
    const step: number = 2 * delta * u;
    const upper: number = controllable[i + 1]![1];
    let end: number = x + step;
    if (upper - end <= 4 * Number.EPSILON * (Math.abs(x) + Math.abs(step)))
      end = upper;
    parametrization[i + 1] = Math.min(
      upper,
      Math.max(controllable[i + 1]![0], end),
    );
  }
  return { status: "ok", parametrization, controllable };
}
