import { HUMAN_SEIDEL_ABS_TOLERANCE } from "./HUMAN_SEIDEL_ABS_TOLERANCE";
import { HUMAN_SEIDEL_REL_TOLERANCE } from "./HUMAN_SEIDEL_REL_TOLERANCE";
import type { IHumanSeidelFeasible1 } from "./IHumanSeidelFeasible1";
import type { IHumanSeidelFeasible2 } from "./IHumanSeidelFeasible2";
import type { IHumanSeidelInfeasible } from "./IHumanSeidelInfeasible";
import { prepareEvaluateHumanSeidelRow } from "./prepareEvaluateHumanSeidelRow";
import { solveHumanSeidel1 } from "./solveHumanSeidel1";

/*
 * Seidel's linear program in two variables as TOPP-RA's default solver solves
 * it, ported from github.com/hungpham2511/toppra cpp/src/toppra/solver/seidel.cpp
 * (`solve_lp2d`) at commit 8a2a9252e42089f1082d8d5d69b9852f32d0b338 (MIT,
 * Copyright (c) 2017 Hung Pham): `max v' x` subject to `A [x' 1]' <= 0` and
 * `low <= x <= high`, a row `[a, b, c]` being `a x0 + b x1 + c <= 0`. Seidel's
 * algorithm (Seidel 1991, "Small-dimensional linear programming and convex
 * hulls made easy", Discrete Comput. Geom. 6:423) adds the constraints one at a
 * time and, where the optimum so far violates one, solves the one-variable
 * program on that constraint's line.
 * Parameter v: The objective.
 * Parameter A: The rows.
 * Parameter low: The variables' lower bounds.
 * Parameter high: The variables' upper bounds.
 * Returns: The optimum, or infeasibility.
 */
export function solveHumanSeidel2(
  v: Readonly<[number, number]>,
  A: readonly Readonly<[number, number, number]>[],
  low: Readonly<[number, number]>,
  high: Readonly<[number, number]>,
): IHumanSeidelFeasible2 | IHumanSeidelInfeasible {
  const current: [number, number] = [0, 0];

  // The fixed bounds: a variable whose bounds cross by no more than the
  // tolerance is held at their middle, leaving a one-variable program.
  for (let i: number = 0; i < 2; ++i) {
    if (low[i]! > high[i]!) {
      if (
        low[i]! - high[i]! >
          Math.max(
            2 * HUMAN_SEIDEL_ABS_TOLERANCE,
            Math.max(Math.abs(low[i]!), Math.abs(high[i]!)) *
              HUMAN_SEIDEL_REL_TOLERANCE,
          ) ||
        low[i] === Infinity ||
        high[i] === -Infinity
      )
        return { feasible: false };
      const j: number = 1 - i;
      const optvar: [number, number] = [0, 0];
      optvar[i] = (low[i]! + high[i]!) / 2;
      const rows: [number, number][] = A.map(
        (row: Readonly<[number, number, number]>): [number, number] => [
          row[j]!,
          row[2] + optvar[i]! * row[i]!,
        ],
      );
      rows.push([-1, low[j]!], [1, -high[j]!]);
      const solved: IHumanSeidelFeasible1 | IHumanSeidelInfeasible =
        solveHumanSeidel1([v[j]!, 0], rows);
      if (!solved.feasible) return { feasible: false };
      optvar[j] = solved.optvar;
      return { feasible: true, optvar };
    }
    current[i] = v[i]! > 0 ? high[i]! : low[i]!;
  }

  const values = A.map(prepareEvaluateHumanSeidelRow);
  // The linear rows, one at a time.
  for (let i: number = 0; i < A.length; ++i) {
    const row: Readonly<[number, number, number]> = A[i]!;
    if (values[i]!(current) < HUMAN_SEIDEL_ABS_TOLERANCE)
      continue;

    // The origin projected onto the row's line, and the line's direction.
    const norm: number = row[0] * row[0] + row[1] * row[1];
    const zero: [number, number] = [
      (row[0] * -row[2]) / norm,
      (row[1] * -row[2]) / norm,
    ];
    const tangent: [number, number] = [-row[1], row[0]];
    const objective: [number, number] = [
      v[0] * tangent[0] + v[1] * tangent[1],
      0,
    ];

    // Every earlier row and the four bounds, projected onto the line.
    const rows: [number, number][] = [];
    for (let j: number = 0; j < i; ++j)
      rows.push(project(A[j]!, tangent, zero, values[j]!));
    rows.push(project([-1, 0, low[0]], tangent, zero));
    rows.push(project([1, 0, -high[0]], tangent, zero));
    rows.push(project([0, -1, low[1]], tangent, zero));
    rows.push(project([0, 1, -high[1]], tangent, zero));

    const solved: IHumanSeidelFeasible1 | IHumanSeidelInfeasible =
      solveHumanSeidel1(objective, rows);
    if (!solved.feasible) return { feasible: false };
    current[0] = zero[0] + solved.optvar * tangent[0];
    current[1] = zero[1] + solved.optvar * tangent[1];
  }
  return { feasible: true, optvar: current };
}

/*
 * A row projected onto the line `zero + t tangent`
 * (`internal::project_linear_constraint`).
 */
function project(
  row: Readonly<[number, number, number]>,
  tangent: Readonly<[number, number]>,
  zero: Readonly<[number, number]>,
  evaluate = prepareEvaluateHumanSeidelRow(row),
): [number, number] {
  return [
    row[0] * tangent[0] + row[1] * tangent[1],
    evaluate(zero),
  ];
}
