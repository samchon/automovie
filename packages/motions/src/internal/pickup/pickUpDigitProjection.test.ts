import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { pickUpDigitProjection } from "./pickUpDigitProjection";

test("projects the opening and active material gap independently", (): void => {
  const reference = [0, 0, 4, -20, 0, 0, 0, 0, 0];
  const result = pickUpDigitProjection(read, 0.038, [0.005, 0.006], reference);

  assert.ok(Math.abs(result.angles[0]! - 18) < 0.001);
  assert.ok(Math.abs(result.angles[1]! - 5) < 0.001);
  assert.equal(result.angles[2], 4);
  assert.equal(result.angles[3], 0);
  assert.ok(result.error < 0.000001);
  assert.deepEqual(reference, [0, 0, 4, -20, 0, 0, 0, 0, 0]);
  assert.deepEqual(
    pickUpDigitProjection(read, 0.038, [0.005, 0.006], reference),
    result,
  );
});

test("keeps the joint limit and reports a physically unreachable opening", (): void => {
  const reference = [0, 12, 4, 0, 0, 0, 0, 0, 0];
  const result = pickUpDigitProjection(read, 0.100, [0.005, 0.006], reference);

  assert.equal(result.angles[0], 42);
  assert.ok(Math.abs(result.error - 0.038) < 1e-9);
});

function read(angles: readonly number[], rows?: readonly number[]): number[] {
  const values = [
    0.020 + 0.001 * angles[0]!,
    0.001 * angles[1]!,
    0.010 + 0.001 * angles[2]!,
  ];
  return rows === undefined ? values : rows.map((index) => values[index]!);
}
