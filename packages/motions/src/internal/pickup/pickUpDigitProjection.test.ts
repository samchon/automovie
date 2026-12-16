
import assert from "node:assert/strict";
import { test } from "vitest";
import { nclose } from "@automovie/config";
import type { IPickUpDigitSample } from "./IPickUpDigitSample";
import { pickUpDigitProjection } from "./pickUpDigitProjection";

// The first coordinate opens the jaws. The fourth has a zero lower stop.
const LIMITS = [
  [-33, 42], [-26.5, 26.5], [-8.5, 8.5], [0, 55], [-5, 90],
  [-25, 90], [-30, 30], [0, 115], [-20, 90],
] as const;

test("projects the opening and active material gap independently", (): void => {
  const reference = [0, 0, 4, -20, 0, 0, 0, 0, 0];
  const result = pickUpDigitProjection(read, 0.038, [0.005, 0.006], reference, LIMITS);

  assert.ok(Math.abs(result.angles[0]! - 18) < 0.001);
  assert.ok(Math.abs(result.angles[1]! - 5) < 0.001);
  assert.equal(result.angles[2], 4);
  assert.equal(result.angles[3], 0);
  assert.ok(result.error < 0.000001);
  assert.deepEqual(reference, [0, 0, 4, -20, 0, 0, 0, 0, 0]);
  assert.deepEqual(
    pickUpDigitProjection(read, 0.038, [0.005, 0.006], reference, LIMITS),
    result,
  );
});

test("keeps the joint limit and reports a physically unreachable opening", (): void => {
  const reference = [0, 12, 4, 0, 0, 0, 0, 0, 0];
  const result = pickUpDigitProjection(read, 0.100, [0.005, 0.006], reference, LIMITS);

  assert.equal(result.angles[0], 42);
  assert.ok(Math.abs(result.error - 0.038) < 1e-9);
});

test("an interpolated grip skips projection only after checking the new contacts", (): void => {
  // The two independent linear clearances model a bar and the next finger.
  // The midpoint opens 38 mm and leaves 5 mm and 14 mm respectively.
  const reference: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  const sample: IPickUpDigitSample = { angles: [18, 5, 4, 0, 0, 0, 0, 0, 0], tolerance: 0.0005 };
  let evaluations: number = 0;
  function measured(angles: readonly number[], rows?: readonly number[]): number[] {
    ++evaluations;
    return read(angles, rows);
  }
  const dense: ReturnType<typeof pickUpDigitProjection> =
    pickUpDigitProjection(measured, 0.038, [0.005, 0.014], reference, LIMITS);
  assert.ok(evaluations > 1);
  evaluations = 0;
  const accepted: typeof dense =
    pickUpDigitProjection(measured, 0.038, [0.005, 0.014], reference, LIMITS, sample);
  assert.equal(evaluations, 1);
  assert.ok(nclose(accepted.error, 0, 1e-12));
  for (const i of [0, 1, 2])
    assert.ok(nclose(accepted.angles[i]!, dense.angles[i]!, 0.001));

  // Even a sub-tolerance penetration must force an independent fit.
  for (const [opening, bar, neighbour] of [
    [0.038, 0.0051, 0.014],
    [0.038, 0.005, 0.0141],
    [0.039, 0.005, 0.014],
  ] as const) {
    evaluations = 0;
    const corrected: typeof dense =
      pickUpDigitProjection(measured, opening, [bar, neighbour], reference, LIMITS, sample);
    assert.ok(evaluations > 1);
    const [aperture, first, second] = read(corrected.angles);
    assert.ok(nclose(aperture!, opening, 2e-7));
    assert.ok(first! >= bar - 2e-7 && second! >= neighbour - 2e-7);
  }

  // An out-of-range proposal cannot claim the opening of its unclamped joint.
  const bounded: typeof dense = pickUpDigitProjection(measured, 0.1, [0, 0], reference, LIMITS, {
    ...sample, angles: [80, ...reference.slice(1)],
  });
  assert.equal(bounded.angles[0], 42);
  assert.ok(nclose(bounded.error, 0.038, 1e-9));
});

function read(angles: readonly number[], rows?: readonly number[]): number[] {
  const values = [
    0.020 + 0.001 * angles[0]!,
    0.001 * angles[1]!,
    0.010 + 0.001 * angles[2]!,
  ];
  return rows === undefined ? values : rows.map((index) => values[index]!);
}
