import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareSupportContactOnSurface } from "./prepareSupportContactOnSurface";

describe("prepareSupportContactOnSurface", async () => {
  const body = await humanFixtureBody("m-average");
  const edge = { x: 1, y: 0.75, z: 2 };

  test("sets a hand out by the shoulder half-width on its side, inset by its share of the forearm and hand", () => {
    const reach: number = body.measure.forearm + body.measure.hand;
    const left = prepareSupportContactOnSurface(body, { part: "leftHand", kind: "bear", target: "on", inset: 0.5 })(edge, 0);
    assert.ok(vclose(left, { x: 1 + body.measure.shoulderHalfWidth, y: 0.75, z: 2 + 0.5 * reach }, 1e-12));
    const right = prepareSupportContactOnSurface(body, { part: "rightHand", kind: "bear", target: "on" })(edge, 0);
    assert.ok(vclose(right, { x: 1 - body.measure.shoulderHalfWidth, y: 0.75, z: 2 }, 1e-12));
  });

  test("centres an unsided part on the edge and turns the offset with the yaw", () => {
    assert.ok(vclose(prepareSupportContactOnSurface(body, { part: "seat", kind: "bear", target: "on" })(edge, 0), edge, 1e-15));
    const knee = prepareSupportContactOnSurface(body, { part: "leftKnee", kind: "bear", target: "on" })(edge, 90);
    assert.ok(vclose(knee, { x: 1, y: 0.75, z: 2 - body.measure.hipHalfWidth }, 1e-12));
  });
});
