import { assert, test } from "../../../../../../test/src/support/unit";

import { catchAngleBetween } from "./catchAngleBetween";

test("measures the unsigned angle between two unit directions in degrees", () => {
  const x = { x: 1, y: 0, z: 0 };
  for (const [other, degrees] of [
    [x, 0],
    [{ x: 0, y: 1, z: 0 }, 90],
    [{ x: 0, y: 0, z: -1 }, 90],
    [{ x: -1, y: 0, z: 0 }, 180],
    [{ x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 }, 45],
    [{ x: -0.5, y: 0, z: Math.sqrt(3) / 2 }, 120],
  ] as const)
    assert.ok(Math.abs(catchAngleBetween(x, other) - degrees) < 1e-9, `${degrees} degrees`);
});

test("is symmetric in its two directions", () => {
  const a = { x: 0.6, y: 0.8, z: 0 };
  const b = { x: 0, y: 0.6, z: 0.8 };
  assert.equal(catchAngleBetween(a, b), catchAngleBetween(b, a));
});
