import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { grown } from "./grown";

describe("grown", () => {
  test("widens each axis to the collider's bounds", () => {
    assert.deepEqual(
      grown(
        { minimum: { x: 0, y: 0, z: 0 }, maximum: { x: 1, y: 1, z: 1 } },
        { min: { x: -1, y: 0.5, z: 0.2 }, max: { x: 0.5, y: 3, z: 0.8 } },
      ),
      { minimum: { x: -1, y: 0, z: 0 }, maximum: { x: 1, y: 3, z: 1 } },
    );
  });

  test("keeps a box that already holds the bounds", () => {
    assert.deepEqual(
      grown(
        { minimum: { x: -2, y: -2, z: -2 }, maximum: { x: 2, y: 2, z: 2 } },
        { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } },
      ),
      { minimum: { x: -2, y: -2, z: -2 }, maximum: { x: 2, y: 2, z: 2 } },
    );
  });
});
