import { assert, describe, it } from "../../../../../../../tooling/test-runner/src/support/unit";
import { retainedSocket } from "./retainedSocket";

describe("retainedSocket", () => {
  it("holds the ball by name and a point relative to the ankle", () => {
    assert.equal(retainedSocket("ball"), "ball");
    const point = { x: 0, y: -0.05, z: 0.12 };
    assert.deepEqual(retainedSocket(point), point);
    assert.deepEqual(retainedSocket({ type: "point", point }), point);
  });

  it("holds no other sole socket and nothing without a socket", () => {
    assert.equal(retainedSocket("heel"), undefined);
    assert.equal(retainedSocket(undefined), undefined);
  });
});
