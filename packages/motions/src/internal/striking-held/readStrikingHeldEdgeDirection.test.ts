import type { IAutoMovieVector3 } from "@automovie/interface";

import { readStrikingHeldEdgeDirection } from "./readStrikingHeldEdgeDirection";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

function close(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) < 1e-12);
}

test("keeps the part of the direction across the axis, normalised", () => {
  // (1, 1, 0) across the +X axis leaves (0, 1, 0).
  close(readStrikingHeldEdgeDirection({ x: 1, y: 0, z: 0 }, { x: 1, y: 1, z: 0 }), { x: 0, y: 1, z: 0 });
  close(readStrikingHeldEdgeDirection({ x: 0, y: 0, z: 1 }, { x: 3, y: 4, z: 7 }), { x: 0.6, y: 0.8, z: 0 });
});

test("falls back to +Y, then +Z, when the direction runs along the axis", () => {
  close(readStrikingHeldEdgeDirection({ x: 1, y: 0, z: 0 }, { x: -2, y: 0, z: 0 }), { x: 0, y: 1, z: 0 });
  close(readStrikingHeldEdgeDirection({ x: 0, y: 1, z: 0 }, { x: 0, y: 5, z: 0 }), { x: 0, y: 0, z: 1 });
});

test("takes given fallbacks in order, and +X when none crosses the axis", () => {
  const axis: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  close(readStrikingHeldEdgeDirection(axis, axis, [{ x: 0, y: -1, z: 0 }, { x: 0, y: 1, z: -2 }]), { x: 0, y: 0, z: -1 });
  close(readStrikingHeldEdgeDirection(axis, axis, []), { x: 1, y: 0, z: 0 });
});
