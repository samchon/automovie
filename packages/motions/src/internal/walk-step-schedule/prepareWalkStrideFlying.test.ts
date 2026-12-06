import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareWalkStrideFlying } from "./prepareWalkStrideFlying";

describe("prepareWalkStrideFlying", async () => {
  const body = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {}).entry;

  test("returns undefined for both feet when both are planted and doubleFlight is false", () => {
    const flying = prepareWalkStrideFlying(entry, false);
    assert.equal(flying("left"), undefined);
    assert.equal(flying("right"), undefined);
  });

  test("returns only the unplanted foot in single flight and clones its ankle and velocity", () => {
    const singleFlightEntry = {
      ...entry,
      feet: {
        ...entry.feet,
        left: {
          ...entry.feet.left,
          planted: false,
          velocity: { x: 0.1, y: -0.2, z: 1.5 },
        },
      },
    };
    const flying = prepareWalkStrideFlying(singleFlightEntry, false);
    assert.equal(flying("right"), undefined);
    const left = flying("left");
    assert.ok(left !== undefined);
    assert.deepEqual(left.velocity, { x: 0.1, y: -0.2, z: 1.5 });
    assert.notEqual(left.velocity, singleFlightEntry.feet.left.velocity);
    assert.deepEqual(left.foot.placement.ankle, singleFlightEntry.feet.left.ankle);
  });

  test("returns both feet when doubleFlight is true", () => {
    const flying = prepareWalkStrideFlying(entry, true);
    assert.ok(flying("left") !== undefined);
    assert.ok(flying("right") !== undefined);
  });
});
