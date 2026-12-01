import type { IHumanPathParameterizationStages } from "./IHumanPathParameterizationStages";
import type { IHumanSeidelFeasible2 } from "./IHumanSeidelFeasible2";
import type { IHumanSeidelInfeasible } from "./IHumanSeidelInfeasible";
import { solveHumanSeidel2 } from "./solveHumanSeidel2";

/*
 * One TOPP-RA stage's program (`Seidel::solveStagewiseOptim`,
 * cpp/src/toppra/solver/seidel.cpp, github.com/hungpham2511/toppra at commit
 * 8a2a9252e42089f1082d8d5d69b9852f32d0b338, MIT, Copyright (c) 2017 Hung
 * Pham): minimise `g' (u, x)` with x within `x` and the next stage's x within
 * `next`. Rows 0 and 1 of the stage, the next stage's bounds, are written in
 * place before the solve.
 * Parameter stages: The prepared stages.
 * Parameter i: The stage.
 * Parameter g: The objective on (u, x).
 * Parameter x: The bounds on this stage's x.
 * Parameter next: The bounds on the next stage's x.
 * Returns: The optimum, or infeasibility.
 */
export function solveHumanPathStage(
  stages: IHumanPathParameterizationStages,
  i: number,
  g: Readonly<[number, number]>,
  x: Readonly<[number, number]>,
  next: Readonly<[number, number]>,
): IHumanSeidelFeasible2 | IHumanSeidelInfeasible {
  const low: [number, number] = [
    stages.low[i]![0],
    Math.max(stages.low[i]![1], x[0]),
  ];
  const high: [number, number] = [
    stages.high[i]![0],
    Math.min(stages.high[i]![1], x[1]),
  ];
  const rows: [number, number, number][] = stages.rows[i]!;
  if (i < stages.deltas.length) {
    const delta: number = stages.deltas[i]!;
    rows[0] = next[0] <= -Infinity ? [0, 0, -1] : [-2 * delta, -1, next[0]];
    rows[1] = next[1] >= Infinity ? [0, 0, -1] : [2 * delta, 1, -next[1]];
  } else {
    rows[0] = [0, 0, -1];
    rows[1] = [0, 0, -1];
  }
  return solveHumanSeidel2([-g[0], -g[1]], rows, low, high);
}
