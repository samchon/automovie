import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareRetainedPoint } from "./prepareRetainedPoint";

test("moves a point without a material straight between its ends by the ratio", () => {
  const point = prepareRetainedPoint([{ x: 0, y: 0, z: 0 }, { x: 2, y: 1, z: -4 }], undefined);
  assert.ok(vclose(point(0.25, []), { x: 0.5, y: 0.25, z: -1 }, 1e-15));
  assert.ok(vclose(point(1, []), { x: 2, y: 1, z: -4 }, 1e-15));
});
