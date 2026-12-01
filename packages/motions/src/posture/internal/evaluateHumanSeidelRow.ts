/*
 * A Seidel row's value at a point, `c + a x0 + b x1`, a zero coefficient of an
 * infinite variable counted as zero (toppra `value`,
 * cpp/src/toppra/solver/seidel.cpp at commit
 * 8a2a9252e42089f1082d8d5d69b9852f32d0b338, MIT, Copyright (c) 2017 Hung
 * Pham).
 * Parameter row: The row `[a, b, c]`.
 * Parameter x: The point.
 * Returns: The value.
 */
export function evaluateHumanSeidelRow(
  row: Readonly<[number, number, number]>,
  x: Readonly<[number, number]>,
): number {
  let result: number = row[2];
  for (let i: number = 0; i < 2; ++i)
    result += row[i] === 0 ? 0 : row[i]! * x[i]!;
  return result;
}
