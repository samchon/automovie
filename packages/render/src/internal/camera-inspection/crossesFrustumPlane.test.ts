import assert from "node:assert/strict";
import { test } from "vitest";
import { Box3, Plane, Vector3 } from "three";

import { crossesFrustumPlane } from "./crossesFrustumPlane";

test("classifies the outside corner for either plane orientation", () => {
  const box = new Box3(new Vector3(), new Vector3(1, 1, 1));
  const inward = new Vector3(1, 0, 0);

  assert.equal(crossesFrustumPlane(box, new Plane(inward, -0.5)), true);
  assert.equal(crossesFrustumPlane(box, new Plane(inward, 0)), false);
  assert.equal(crossesFrustumPlane(box, new Plane(inward, 0.5)), false);
  assert.equal(
    crossesFrustumPlane(box, new Plane(new Vector3(-1, 0, 0), 0.5)),
    true,
  );
});

test("measures an oblique plane at the corner farthest outside", () => {
  // The normal (0.6, -0.8, 0) points inward, so the outermost corner of the box
  // from (1, 2, 3) to (3, 5, 7) has x = 1 and y = 5: 0.6 - 4 = -3.4 from the
  // origin's plane. The plane through that corner has the constant 3.4.
  const box = new Box3(new Vector3(1, 2, 3), new Vector3(3, 5, 7));
  const normal = new Vector3(0.6, -0.8, 0);
  // 32 ulps of 1 + 0.6 + 4 + 0 + 3.4 = 9 make a slack of 6.4e-14 m.
  assert.equal(crossesFrustumPlane(box, new Plane(normal, 3.4)), false);
  assert.equal(crossesFrustumPlane(box, new Plane(normal, 3.4 - 3e-14)), false);
  assert.equal(crossesFrustumPlane(box, new Plane(normal, 3.4 - 1e-13)), true);
  // Turned round, the outermost corner has x = 3 and y = 2: -1.8 + 1.6 = -0.2.
  assert.equal(crossesFrustumPlane(box, new Plane(normal.clone().negate(), -0.3)), true);
  assert.equal(crossesFrustumPlane(box, new Plane(normal.clone().negate(), 0.2 + 1e-13)), false);
});

test("distinguishes coordinate rounding from a genuine translated crossing", () => {
  const origin = 1048576;
  const box = new Box3(
    new Vector3(origin, 0, 0),
    new Vector3(origin + 1, 1, 1),
  );
  const inward = new Vector3(1, 0, 0);

  assert.equal(crossesFrustumPlane(box, new Plane(inward, -origin)), false);
  assert.equal(
    crossesFrustumPlane(box, new Plane(inward, -origin - (1 / 1073741824))),
    false,
  );
  assert.equal(
    crossesFrustumPlane(box, new Plane(inward, -origin - (1 / 65536))),
    true,
  );
});
