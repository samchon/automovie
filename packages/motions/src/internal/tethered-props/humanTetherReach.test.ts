import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanTetherReach } from "./humanTetherReach";

describe("humanTetherReach", () => {
  test("slides the far end level toward the near end until the line is taut", () => {
    const near = { x: 1, y: 0, z: 1 };
    const pulled = humanTetherReach(near, { x: 7, y: 3, z: 9 }, 5);
    assert.equal(pulled.y, 3);
    assert.ok(Math.abs(Math.hypot(pulled.x - near.x, pulled.y - near.y, pulled.z - near.z) - 5) < 1e-12);
    // It stays on the level run toward the far end: (6, 8) scaled to the 4 m run.
    assert.ok(Math.abs(pulled.x - (1 + 2.4)) < 1e-12 && Math.abs(pulled.z - (1 + 3.2)) < 1e-12);
  });

  test("brings the far end over the near one when the rise alone spends the line", () => {
    assert.deepEqual(humanTetherReach({ x: 0, y: 0, z: 0 }, { x: 3, y: 6, z: 4 }, 5), { x: 0, y: 6, z: 0 });
  });

  test("keeps a far end straight over the near one where it is", () => {
    assert.deepEqual(humanTetherReach({ x: 2, y: 0, z: 2 }, { x: 2, y: 9, z: 2 }, 1), { x: 2, y: 9, z: 2 });
  });
});
