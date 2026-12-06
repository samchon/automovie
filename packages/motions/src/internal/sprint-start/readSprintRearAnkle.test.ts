import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readSprintRearAnkle } from "./readSprintRearAnkle";

test("puts the rear ankle behind the hip at the prescribed knee angle", () => {
  const result: number | undefined = readSprintRearAnkle(
    { u: 1, v: 0.4 },
    { u: -2, v: 0.1 },
    0.3,
    0.4,
    90,
  );
  // A right-angle knee gives 0.5 m of reach. A 0.3 m drop leaves 0.4 m behind.
  assert.ok(result !== undefined && Math.abs(result - 0.6) < 1e-12);
});

test("refuses a vertical drop with no reach left behind the hip", () => {
  assert.equal(
    readSprintRearAnkle({ u: 1, v: 0.75 }, { u: 0, v: 0 }, 0.25, 0.5, 180),
    undefined,
  );
  assert.equal(
    readSprintRearAnkle({ u: 1, v: 0.8 }, { u: 0, v: 0 }, 0.25, 0.5, 180),
    undefined,
  );
});
