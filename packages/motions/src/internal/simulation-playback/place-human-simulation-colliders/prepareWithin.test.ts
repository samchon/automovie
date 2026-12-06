import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareWithin } from "./prepareWithin";

describe("prepareWithin", () => {
  const within: ReturnType<typeof prepareWithin> = prepareWithin({
    minimum: { x: 0, y: 0, z: 0 },
    maximum: { x: 1, y: 1, z: 1 },
  });

  test("admits bounds that overlap or touch the box", () => {
    assert.equal(within({ min: { x: 0.5, y: 0.5, z: 0.5 }, max: { x: 2, y: 2, z: 2 } }), true);
    assert.equal(within({ min: { x: 1, y: -1, z: 0 }, max: { x: 3, y: 0, z: 1 } }), true);
    assert.equal(within({ min: { x: -5, y: -5, z: -5 }, max: { x: 5, y: 5, z: 5 } }), true);
  });

  test("refuses bounds apart from the box on any one axis", () => {
    assert.equal(within({ min: { x: 1.01, y: 0, z: 0 }, max: { x: 2, y: 1, z: 1 } }), false);
    assert.equal(within({ min: { x: 0, y: -2, z: 0 }, max: { x: 1, y: -0.01, z: 1 } }), false);
    assert.equal(within({ min: { x: 0, y: 0, z: 1.5 }, max: { x: 1, y: 1, z: 2 } }), false);
  });
});
