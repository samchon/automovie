import { Box3, Plane, Vector3 } from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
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

test("distinguishes coordinate rounding from a genuine translated crossing", () => {
  const origin = 2 ** 20;
  const box = new Box3(
    new Vector3(origin, 0, 0),
    new Vector3(origin + 1, 1, 1),
  );
  const inward = new Vector3(1, 0, 0);

  assert.equal(crossesFrustumPlane(box, new Plane(inward, -origin)), false);
  assert.equal(
    crossesFrustumPlane(box, new Plane(inward, -origin - 2 ** -30)),
    false,
  );
  assert.equal(
    crossesFrustumPlane(box, new Plane(inward, -origin - 2 ** -16)),
    true,
  );
});
