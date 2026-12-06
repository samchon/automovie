import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanCustodyReboundBall } from "./prepareHumanCustodyReboundBall";

const SPHERE = { radius: 0.11, centre: { x: 0, y: 0, z: 0 } };
const BODY = { mass: 0.45, centerOfMass: null };

describe("prepareHumanCustodyReboundBall", () => {
  test("takes the sphere's friction, then kinetic, then static, then none", () => {
    for (const [sphere, body, friction] of [
      [{ ...SPHERE, tangentialFriction: 0.2 }, { ...BODY, kineticFriction: 0.4, friction: 0.6 }, 0.2],
      [SPHERE, { ...BODY, kineticFriction: 0.4, friction: 0.6 }, 0.4],
      [SPHERE, { ...BODY, friction: 0.6 }, 0.6],
      [SPHERE, BODY, 0],
      [SPHERE, undefined, 0],
    ] as const)
      assert.equal(prepareHumanCustodyReboundBall(body, sphere)(0).friction, friction);
  });

  test("takes the body's gyration or a solid sphere's 2/5, and passes the lift through", () => {
    const solid = prepareHumanCustodyReboundBall(BODY, SPHERE);
    assert.deepEqual(solid(0.03), { lift: 0.03, friction: 0, gyration: 2 / 5 });
    // A thin shell's gyration is 2/3.
    const shell = prepareHumanCustodyReboundBall({ ...BODY, contact: { gyration: 2 / 3 } }, SPHERE);
    assert.equal(shell(0).gyration, 2 / 3);
  });
});
