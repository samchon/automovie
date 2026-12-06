import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IPickUpStepReach } from "./IPickUpStepReach";
import { readPickUpStepReach } from "./readPickUpStepReach";

const START = { x: 0, y: 0, z: 0 };
const FORWARD = { x: 1, y: 0, z: 0 };

test("returns the shortest foot step that reaches both wrist positions", (): void => {
  const reaches: IPickUpStepReach[] = [
    [{ x: 2, y: 0.6, z: 0 }, 1],
    [{ x: 3, y: 0, z: 0 }, 1.2],
  ];
  // The second sphere first admits the shoulder at 1.8 m.
  const step = readPickUpStepReach(START, FORWARD, reaches, 4);
  assert.ok(step !== null && Math.abs(step - 3.6) < 1e-12);
  assert.equal(readPickUpStepReach(START, FORWARD, reaches, 3.5), null);
});

test("admits a tangency at the step limit", (): void => {
  const tangency: IPickUpStepReach = [{ x: 1, y: 1, z: 0 }, 1];
  assert.equal(readPickUpStepReach(START, FORWARD, [tangency], 2), 2);
});

test("refuses a reach sphere that misses the shoulder's line", (): void => {
  const unreachable: IPickUpStepReach = [{ x: 2, y: 2, z: 0 }, 1];
  assert.equal(readPickUpStepReach(START, FORWARD, [unreachable], 10), null);
});
