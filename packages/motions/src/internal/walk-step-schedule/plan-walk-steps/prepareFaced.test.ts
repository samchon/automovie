import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareFaced } from "./prepareFaced";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${actual} against ${expected}`);
}

test("faces a fixed yaw on the turn nearest the walk's own", () => {
  const faced: ReturnType<typeof prepareFaced> = prepareFaced({ type: "yaw", yaw: 10 }, 350);
  near(faced({ x: 0, y: 0, z: 0 }), 370);
  near(faced({ x: 5, y: 0, z: -3 }), 370);
});

test("faces a world point from each place, unwrapped near the walk's yaw", () => {
  const faced: ReturnType<typeof prepareFaced> = prepareFaced(
    { type: "toward", toward: { x: 0, y: 0, z: 0 } },
    170,
  );
  // Beside a walk yawed 170°: from (0, -1) the point lies ahead, 0°; from
  // (1, 0) at -90°, read on the nearer turn as 270°; from (0, 1) behind, 180°.
  near(faced({ x: 0, y: 0, z: -1 }), 0);
  near(faced({ x: 1, y: 0, z: 0 }), 270);
  near(faced({ x: 0, y: 0, z: 1 }), 180);
});

test("adds the facing's turn to the bearing", () => {
  const faced: ReturnType<typeof prepareFaced> = prepareFaced(
    { type: "toward", toward: { x: 0, y: 0, z: 2 }, turn: 90 },
    0,
  );
  near(faced({ x: 0, y: 0, z: 0 }), 90);
});
