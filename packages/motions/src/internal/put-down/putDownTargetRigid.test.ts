import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { putDownTargetRigid } from "./putDownTargetRigid";

const ORIGIN = { x: 0, y: 0, z: 0 };

describe("putDownTargetRigid", () => {
  test("admits unit rotations, including a half turn", () => {
    for (const rotation of [
      { x: 0, y: 0, z: 0, w: 1 },
      { x: 0, y: 1, z: 0, w: 0 },
      { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
      { x: 0, y: 0, z: 0, w: 1 + 1e-6 },
    ])
      assert.equal(putDownTargetRigid({ position: ORIGIN, rotation }), true, JSON.stringify(rotation));
  });

  test("refuses a rotation whose norm leaves 1 by more than a millionth", () => {
    for (const rotation of [
      { x: 0, y: 0, z: 0, w: 1 + 2e-6 },
      { x: 0, y: 0, z: 0, w: 0 },
      { x: 1, y: 1, z: 0, w: 0 },
    ])
      assert.equal(putDownTargetRigid({ position: ORIGIN, rotation }), false, JSON.stringify(rotation));
  });
});
