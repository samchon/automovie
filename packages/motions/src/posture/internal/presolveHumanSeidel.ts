import { HUMAN_SEIDEL_ABS_TOLERANCE } from "./HUMAN_SEIDEL_ABS_TOLERANCE";
import { HUMAN_SEIDEL_REL_TOLERANCE } from "./HUMAN_SEIDEL_REL_TOLERANCE";

/*
 * Presolve a two-variable Seidel program's rows from `first` on, in place,
 * ported from github.com/hungpham2511/toppra cpp/src/toppra/solver/seidel.cpp
 * (`presolve`) at commit 8a2a9252e42089f1082d8d5d69b9852f32d0b338 (MIT,
 * Copyright (c) 2017 Hung Pham): each row `[a, b, c]` (`a x0 + b x1 + c <= 0`)
 * is normalised; a row on one variable is folded into that variable's bound;
 * of rows with the same direction only the tightest is kept. A removed row
 * becomes `[0, 0, -1]`.
 * Parameter A: The rows, changed in place.
 * Parameter low: The lower bounds, changed in place.
 * Parameter high: The upper bounds, changed in place.
 * Parameter first: The first row presolved.
 * Returns: False where a row on no variable cannot be met.
 */
export function presolveHumanSeidel(
  A: [number, number, number][],
  low: [number, number],
  high: [number, number],
  first: number,
): boolean {
  let feasible: boolean = true;
  for (let k: number = first; k < A.length; ++k) {
    const row: [number, number, number] = A[k]!;
    const n: number = Math.sqrt(row[0] * row[0] + row[1] * row[1]);
    if (n === 0) {
      if (row[2] > HUMAN_SEIDEL_ABS_TOLERANCE) feasible = false;
      else A[k] = [0, 0, -1];
      continue;
    }
    row[0] /= n;
    row[1] /= n;
    row[2] /= n;
    for (let j: number = 0; j < 2; ++j)
      if (row[1 - j] === 0) {
        if (row[j]! > 0) high[j] = Math.min(high[j]!, -row[2] / row[j]!);
        else low[j] = Math.max(low[j]!, -row[2] / row[j]!);
        A[k] = [0, 0, -1];
        break;
      }
  }

  for (let k: number = first; k < A.length; ++k) {
    if (A[k]![0] === 0 && A[k]![1] === 0) continue;
    for (let j: number = first; j < k; ++j) {
      if (
        (A[j]![0] === 0 && A[j]![1] === 0) ||
        Math.sqrt((A[j]![0] - A[k]![0]) ** 2 + (A[j]![1] - A[k]![1]) ** 2) >
          HUMAN_SEIDEL_REL_TOLERANCE
      )
        continue;
      const looser: number = A[j]![2] < A[k]![2] ? j : k;
      A[looser] = [0, 0, -1];
      if (looser === k) break;
    }
  }
  return feasible;
}
