/**
 * A Seidel row's value at a point, `c + a x0 + b x1`, a zero coefficient of an
 * infinite variable counted as zero (toppra `value`,
 * cpp/src/toppra/solver/seidel.cpp at commit
 * 8a2a9252e42089f1082d8d5d69b9852f32d0b338, MIT, Copyright (c) 2017 Hung
 * Pham).
 * Parameter row: The row `[a, b, c]`.
 * Returns: The reader of the value at a point.
 */
export function prepareEvaluateHumanSeidelRow([a, b, c]: Readonly<
  [number, number, number]
>): (x: Readonly<[number, number]>) => number {
  return (x: Readonly<[number, number]>): number =>
    c + (a === 0 ? 0 : a * x[0]) + (b === 0 ? 0 : b * x[1]);
}
