import { TestValidator } from "@nestia/e2e";

import { pickUpDigitProjection } from "../../../../../packages/motions/src/handling/internal/pickUpDigitProjection";

/**
 * The digit projection asks a finite-difference column only for the aperture
 * row and the constraint rows its step can bind, and fits the same point a
 * reader of every row would give.
 *
 * Scenarios:
 *
 * 1. On a linear contact model with one binding and two slack clearance
 *    constraints, every partial read asks for the aperture row and binding rows
 *    only, and the fit reaches the requested aperture.
 * 2. A reader that builds every row and selects the requested ones gives the
 *    identical fit.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The summary names the row request and the equal fit; the scenarios list the model and the two readers.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the projection with typed in-memory readers and records each request.
 * @evidence contracts/development/testing.md#independent-expectations The model's rows are linear in the angles, so the binding set and the reachable aperture are known before the fit.
 */
export function test_motions_handling_pickup_digit_rows(): void {
  // Row 0 is the aperture in metres; rows 1 to 3 are clearances.
  function full(angles: readonly number[]): number[] {
    const sum: number = angles.reduce(
      (total: number, value: number): number => total + value,
      0,
    );
    return [0.0004 * sum, 0.00001 * angles[0]!, 0.01, 0.02];
  }
  const requests: (readonly number[])[] = [];
  function lazy(angles: readonly number[], rows?: readonly number[]): number[] {
    if (rows === undefined) return full(angles);
    requests.push(rows);
    return rows.map((row: number): number => full(angles)[row]!);
  }
  // Row 1 starts on its bound, so it binds; rows 2 and 3 stay slack.
  const minimums: readonly number[] = [0.0001, 0, 0];
  const reference: readonly number[] = [10, 0, 0, 10, 10, 10, 0, 10, 10];
  const fit: pickUpDigitProjection.IProjection = pickUpDigitProjection(
    lazy,
    0.03,
    minimums,
    reference,
  );
  TestValidator.predicate(
    "columns ask for the aperture and binding rows only",
    requests.length !== 0 &&
      requests.every(
        (rows: readonly number[]): boolean =>
          rows[0] === 0 && !rows.includes(2) && !rows.includes(3),
      ),
  );
  TestValidator.predicate("the fit reaches the aperture", fit.error < 1e-5);

  const whole: pickUpDigitProjection.IProjection = pickUpDigitProjection(
    (angles: readonly number[], rows?: readonly number[]): number[] =>
      rows === undefined
        ? full(angles)
        : rows.map((row: number): number => full(angles)[row]!),
    0.03,
    minimums,
    reference,
  );
  TestValidator.predicate(
    "the fit is the same",
    Object.is(whole.error, fit.error) &&
      whole.angles.every((value: number, i: number): boolean =>
        Object.is(value, fit.angles[i]),
      ),
  );
}
