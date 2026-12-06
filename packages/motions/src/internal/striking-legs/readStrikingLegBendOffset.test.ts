import { readStrikingLegBendOffset } from "./readStrikingLegBendOffset";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const BODY = { measure: { shank: 0.4 } };

test("rises one shank and leads half a shank toward the toes", () => {
  const level = readStrikingLegBendOffset(BODY, { x: 0, y: 0, z: 0, w: 1 });
  assert.deepEqual(level, { x: 0, y: 0.4, z: 0.2 });
  // A quarter turn about +Y points the toes along +X.
  const turned = readStrikingLegBendOffset(BODY, { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 });
  assert.ok(Math.abs(turned.x - 0.2) < 1e-12 && Math.abs(turned.y - 0.4) < 1e-12 && Math.abs(turned.z) < 1e-12);
});
