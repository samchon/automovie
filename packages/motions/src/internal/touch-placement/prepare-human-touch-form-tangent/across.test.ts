import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { across } from "./across";

describe("across", () => {
  test("removes the part along the normal", () => {
    assert.deepEqual(across({ x: 1, y: 2, z: 3 }, { x: 0, y: 1, z: 0 }), { x: 1, y: 0, z: 3 });
  });

  test("leaves a remainder perpendicular to an oblique normal", () => {
    const s: number = Math.SQRT1_2;
    const n = { x: s, y: s, z: 0 };
    const r = across({ x: 2, y: 0, z: 1 }, n);
    assert.ok(Math.abs(r.x * n.x + r.y * n.y + r.z * n.z) < 1e-15);
    assert.ok(Math.abs(r.x - 1) < 1e-15 && Math.abs(r.y + 1) < 1e-15 && r.z === 1);
  });
});
