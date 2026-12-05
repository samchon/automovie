import { assert, test } from "../../../../../test/src/support/unit";
import type { IRacketStanceTransfer } from "./IRacketStanceTransfer";
import { prepareRacketStanceEase } from "./prepareRacketStanceEase";
import { prepareRacketStanceTransfer } from "./prepareRacketStanceTransfer";

test("holds the pelvis toward each bearing foot throughout its opposite swing", () => {
  const transfer: IRacketStanceTransfer = prepareRacketStanceTransfer(
    2,
    6,
    -0.4,
    0.2,
  );
  near(transfer.swings[0].start, 2.68);
  near(transfer.swings[0].end, 3.72);
  near(transfer.swings[1].start, 4.28);
  near(transfer.swings[1].end, 5.32);
  for (const [time, displacement] of [
    [5.32, 0.13],
    [1, 0],
    [3.72, -0.26],
    [4, -0.065],
    [2.68, -0.26],
    [7, 0],
    [4.28, 0.13],
    [4, -0.065],
  ] as const)
    near(transfer.offset(time), displacement);
});

test("clamps a minimum-jerk window and reaches complementary shares on reverse seeks", () => {
  const ease: (t: number) => number = prepareRacketStanceEase({
    start: 4,
    end: 8,
  });
  assert.equal(ease(9), 1);
  assert.equal(ease(3), 0);
  near(ease(7), 0.896484375);
  near(ease(5), 0.103515625);
  near(ease(6), 0.5);
});

/** Compare authored seconds, metre displacements and normalized shares. */
function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} ≈ ${expected}`);
}
