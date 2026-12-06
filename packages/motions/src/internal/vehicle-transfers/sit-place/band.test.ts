import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { band } from "./band";

describe("band", () => {
  const body = { measure: { thigh: 0.45, shank: 0.42 } };

  test("places the ankle nearer with the knee folded than with it planted", () => {
    const [near, far] = band(body, "left");
    assert.ok(near > 0 && near < far, `${near} ${far}`);
    // A planted knee is nearly straight (5 degrees, Perry and Burnfield).
    assert.ok(far < 0.87 && far > 0.99 * 0.87, `${far}`);
    // A folded knee brings the ankle well inside the thigh's length.
    assert.ok(near < 0.45, `${near}`);
  });

  test("gives both legs one band", () => {
    assert.deepEqual(band(body, "right"), band(body, "left"));
  });

  test("scales with the leg", () => {
    const [near, far] = band(body, "left");
    const [nearDouble, farDouble] = band({ measure: { thigh: 0.9, shank: 0.84 } }, "left");
    assert.ok(Math.abs(nearDouble - 2 * near) < 1e-12);
    assert.ok(Math.abs(farDouble - 2 * far) < 1e-12);
  });
});
