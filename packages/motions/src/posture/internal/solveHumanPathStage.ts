import type { IHumanPathParameterizationStages } from "./IHumanPathParameterizationStages";
import type { IHumanSeidelFeasible2 } from "./IHumanSeidelFeasible2";
import type { IHumanSeidelInfeasible } from "./IHumanSeidelInfeasible";
import { solveHumanSeidel2 } from "./solveHumanSeidel2";

/*
 * One TOPP-RA stage's program (`Seidel::solveStagewiseOptim`,
 * cpp/src/toppra/solver/seidel.cpp, github.com/hungpham2511/toppra at commit
 * 8a2a9252e42089f1082d8d5d69b9852f32d0b338, MIT, Copyright (c) 2017 Hung
 * Pham): minimise `g' (u, x)` with x within `x` and the next stage's x within
 * `next`. Rows 0 and 1 of the stage are the next stage's bounds.
 * Parameter stages: The prepared stages.
 * Parameter i: The stage.
 * Returns: The reader of the optimum, or infeasibility, from the objective on
 * (u, x), the bounds on this stage's x and the bounds on the next stage's x.
 */
export function prepareSolveHumanPathStage(
  stages: IHumanPathParameterizationStages,
  i: number,
): (
  g: Readonly<[number, number]>,
  x: Readonly<[number, number]>,
  next: Readonly<[number, number]>,
) => IHumanSeidelFeasible2 | IHumanSeidelInfeasible {
  const [lowU, lowX] = stages.low[i]!;
  const [highU, highX] = stages.high[i]!;
  const rest: readonly [number, number, number][] = stages.rows[i]!.slice(2);
  const delta: number | undefined = stages.deltas[i];
  return (
    g: Readonly<[number, number]>,
    x: Readonly<[number, number]>,
    next: Readonly<[number, number]>,
  ): IHumanSeidelFeasible2 | IHumanSeidelInfeasible =>
    solveHumanSeidel2(
      [-g[0], -g[1]],
      [
        delta === undefined || next[0] <= -Infinity
          ? [0, 0, -1]
          : [-2 * delta, -1, next[0]],
        delta === undefined || next[1] >= Infinity
          ? [0, 0, -1]
          : [2 * delta, 1, -next[1]],
        ...rest,
      ],
      [lowU, Math.max(lowX, x[0])],
      [highU, Math.min(highX, x[1])],
    );
}
