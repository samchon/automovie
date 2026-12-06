import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ratio } from "./ratio";

describe("ratio", () => {
  // Popliteal height 0.08 + 0.42 - 0.07 = 0.43 m.
  const body = { measure: { ankleHeight: 0.08, shank: 0.42, thighRadius: 0.07 } };

  test("reads a seat at popliteal height as one", () => {
    assert.ok(Math.abs(ratio(body, { at: { x: 0, y: 0.43, z: 0 } }) - 1) < 1e-12);
  });

  test("measures the seat from the floor under the feet", () => {
    // A 0.53 m seat on a 0.10 m platform stands 0.43 m above the feet.
    assert.ok(
      Math.abs(ratio(body, { at: { x: 2, y: 0.53, z: -1 } }, 0.1) - 1) < 1e-12,
    );
    // Half the popliteal height above the floor.
    assert.ok(
      Math.abs(ratio(body, { at: { x: 0, y: 0.215, z: 0 } }) - 0.5) < 1e-12,
    );
  });
});
